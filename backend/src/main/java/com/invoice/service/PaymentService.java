package com.invoice.service;

import com.invoice.dto.PaymentRequest;
import com.invoice.dto.PaymentResponse;
import com.invoice.entity.Invoice;
import com.invoice.entity.Payment;
import com.invoice.enums.PaymentStatus;
import com.invoice.exception.BadRequestException;
import com.invoice.exception.ResourceNotFoundException;
import com.invoice.repository.InvoiceRepository;
import com.invoice.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class PaymentService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;

    public PaymentService(InvoiceRepository invoiceRepository, PaymentRepository paymentRepository) {
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public PaymentResponse recordPayment(Long invoiceId, PaymentRequest request) {
        if (request == null || request.getPaymentAmount() == null) {
            throw new BadRequestException("Payment amount is required.");
        }

        if (request.getPaymentAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment amount must be greater than zero.");
        }

        if (request.getPaymentAmount().stripTrailingZeros().scale() > 2) {
            throw new BadRequestException("Payment amount cannot have more than two decimal places.");
        }

        BigDecimal paymentAmount = request.getPaymentAmount().setScale(2, RoundingMode.HALF_UP);

        // Lock invoice row during payment recording to prevent concurrent overpayment
        Invoice invoice = invoiceRepository.findByIdForUpdate(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + invoiceId));

        BigDecimal currentBalance = invoice.getBalance().setScale(2, RoundingMode.HALF_UP);

        if (currentBalance.compareTo(ZERO) == 0) {
            throw new BadRequestException("This invoice is already fully paid.");
        }

        if (paymentAmount.compareTo(currentBalance) > 0) {
            throw new BadRequestException(String.format(
                    "Payment amount ₹%s exceeds the outstanding balance of ₹%s.",
                    paymentAmount.toPlainString(),
                    currentBalance.toPlainString()
            ));
        }

        Payment payment = new Payment();
        payment.setInvoice(invoice);
        payment.setPaymentAmount(paymentAmount);
        payment.setPaymentDate(request.getPaymentDate() != null ? request.getPaymentDate() : LocalDate.now());
        String method = request.getPaymentMethod();
        payment.setPaymentMethod(method == null || method.isBlank() ? "Bank Transfer" : method.trim());

        Payment savedPayment = paymentRepository.save(payment);

        // Recalculate total paid from recorded payments to keep financial totals strictly consistent
        BigDecimal totalPaid = paymentRepository.sumPaymentsByInvoiceId(invoiceId)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal newBalance = invoice.getGrandTotal()
                .subtract(totalPaid)
                .setScale(2, RoundingMode.HALF_UP);

        PaymentStatus newStatus;
        if (totalPaid.compareTo(ZERO) == 0) {
            newStatus = PaymentStatus.UNPAID;
        } else if (newBalance.compareTo(ZERO) <= 0) {
            newBalance = ZERO;
            newStatus = PaymentStatus.PAID;
        } else {
            newStatus = PaymentStatus.PARTIALLY_PAID;
        }

        invoice.setTotalPaid(totalPaid);
        invoice.setBalance(newBalance);
        invoice.setPaymentStatus(newStatus);
        invoiceRepository.save(invoice);

        return new PaymentResponse(
                savedPayment.getId(),
                invoice.getId(),
                savedPayment.getPaymentAmount(),
                savedPayment.getPaymentDate(),
                savedPayment.getPaymentMethod(),
                savedPayment.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsByInvoiceId(Long invoiceId) {
        if (!invoiceRepository.existsById(invoiceId)) {
            throw new ResourceNotFoundException("Invoice not found with id: " + invoiceId);
        }

        return paymentRepository.findByInvoiceIdOrderByPaymentDateDescIdDesc(invoiceId)
                .stream()
                .map(payment -> new PaymentResponse(
                        payment.getId(),
                        invoiceId,
                        payment.getPaymentAmount(),
                        payment.getPaymentDate(),
                        payment.getPaymentMethod(),
                        payment.getCreatedAt()
                ))
                .toList();
    }
}
