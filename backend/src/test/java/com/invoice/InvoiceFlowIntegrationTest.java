package com.invoice;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InvoiceFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Full REST API end-to-end flow: MH & KA GST invoices, payment rules, and dashboard summary")
    void fullEndToEndFlow() throws Exception {
        String mhPayload = """
                {
                  "customerName": "Pune Print Hub",
                  "customerState": "Maharashtra",
                  "invoiceDate": "2026-12-29",
                  "items": [
                    { "description": "Visiting cards", "quantity": 3, "unitPrice": 249.50, "gstRate": 18 },
                    { "description": "Paper bags", "quantity": 10, "unitPrice": 42.00, "gstRate": 5 }
                  ]
                }
                """;

        MvcResult mhResult = mockMvc.perform(post("/api/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mhPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taxableTotal").value(1168.50))
                .andExpect(jsonPath("$.cgstTotal").value(77.87))
                .andExpect(jsonPath("$.sgstTotal").value(77.87))
                .andExpect(jsonPath("$.igstTotal").value(0.00))
                .andExpect(jsonPath("$.grandTotal").value(1324.24))
                .andExpect(jsonPath("$.balance").value(1324.24))
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"))
                .andReturn();

        JsonNode mhJson = objectMapper.readTree(mhResult.getResponse().getContentAsString());
        long mhId = mhJson.get("id").asLong();

        // Karnataka invoice
        String kaPayload = """
                {
                  "customerName": "Bengaluru Retail Co",
                  "customerState": "Karnataka",
                  "invoiceDate": "2026-12-29",
                  "items": [
                    { "description": "Visiting cards", "quantity": 3, "unitPrice": 249.50, "gstRate": 18 },
                    { "description": "Paper bags", "quantity": 10, "unitPrice": 42.00, "gstRate": 5 }
                  ]
                }
                """;

        mockMvc.perform(post("/api/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(kaPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taxableTotal").value(1168.50))
                .andExpect(jsonPath("$.cgstTotal").value(0.00))
                .andExpect(jsonPath("$.sgstTotal").value(0.00))
                .andExpect(jsonPath("$.igstTotal").value(155.73))
                .andExpect(jsonPath("$.grandTotal").value(1324.23))
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"));

        // First payment: 1000.00
        mockMvc.perform(post("/api/invoices/" + mhId + "/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "paymentAmount": 1000.00, "paymentDate": "2026-12-29", "paymentMethod": "UPI" }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentAmount").value(1000.00));

        // Second payment: 324.25 -> must fail with 400
        mockMvc.perform(post("/api/invoices/" + mhId + "/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "paymentAmount": 324.25, "paymentDate": "2026-12-29", "paymentMethod": "Cash" }
                                """))
                .andExpect(status().isBadRequest());

        // Check invoice is still PARTIALLY_PAID with 324.24 balance
        mockMvc.perform(get("/api/invoices/" + mhId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPaid").value(1000.00))
                .andExpect(jsonPath("$.balance").value(324.24))
                .andExpect(jsonPath("$.paymentStatus").value("PARTIALLY_PAID"));

        // Third payment: 324.24 -> PAID
        mockMvc.perform(post("/api/invoices/" + mhId + "/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "paymentAmount": 324.24, "paymentDate": "2026-12-29", "paymentMethod": "Bank Transfer" }
                                """))
                .andExpect(status().isCreated());

        // Confirm PAID status and payment history count
        mockMvc.perform(get("/api/invoices/" + mhId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPaid").value(1324.24))
                .andExpect(jsonPath("$.balance").value(0.00))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.payments.length()").value(2));

        // Verify dashboard reflects real DB balances (only KA invoice 1324.23 remains due)
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOutstandingAmount").value(1324.23))
                .andExpect(jsonPath("$.totalInvoiceCount").value(2))
                .andExpect(jsonPath("$.unpaidInvoiceCount").value(1))
                .andExpect(jsonPath("$.partiallyPaidInvoiceCount").value(0))
                .andExpect(jsonPath("$.paidInvoiceCount").value(1));
    }
}
