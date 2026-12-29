package com.invoice.service;

import com.invoice.dto.DashboardSummaryResponse;
import com.invoice.enums.PaymentStatus;
import com.invoice.repository.InvoiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class DashboardService {

    private final InvoiceRepository invoiceRepository;

    public DashboardService(InvoiceRepository invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        BigDecimal totalOutstanding = safeScale(invoiceRepository.sumTotalOutstanding());
        BigDecimal totalBilled = safeScale(invoiceRepository.sumGrandTotal());
        BigDecimal totalCollected = safeScale(invoiceRepository.sumTotalPaid());

        long totalCount = invoiceRepository.count();
        long unpaidCount = invoiceRepository.countByPaymentStatus(PaymentStatus.UNPAID);
        long partiallyPaidCount = invoiceRepository.countByPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        long paidCount = invoiceRepository.countByPaymentStatus(PaymentStatus.PAID);

        return new DashboardSummaryResponse(
                totalOutstanding,
                totalBilled,
                totalCollected,
                totalCount,
                unpaidCount,
                partiallyPaidCount,
                paidCount
        );
    }

    private BigDecimal safeScale(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
