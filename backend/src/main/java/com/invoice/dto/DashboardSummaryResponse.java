package com.invoice.dto;

import java.math.BigDecimal;

public class DashboardSummaryResponse {

    private BigDecimal totalOutstandingAmount;
    private BigDecimal totalBilledAmount;
    private BigDecimal totalCollectedAmount;
    private long totalInvoiceCount;
    private long unpaidInvoiceCount;
    private long partiallyPaidInvoiceCount;
    private long paidInvoiceCount;

    public DashboardSummaryResponse(BigDecimal totalOutstandingAmount, BigDecimal totalBilledAmount,
                                    BigDecimal totalCollectedAmount, long totalInvoiceCount,
                                    long unpaidInvoiceCount, long partiallyPaidInvoiceCount,
                                    long paidInvoiceCount) {
        this.totalOutstandingAmount = totalOutstandingAmount;
        this.totalBilledAmount = totalBilledAmount;
        this.totalCollectedAmount = totalCollectedAmount;
        this.totalInvoiceCount = totalInvoiceCount;
        this.unpaidInvoiceCount = unpaidInvoiceCount;
        this.partiallyPaidInvoiceCount = partiallyPaidInvoiceCount;
        this.paidInvoiceCount = paidInvoiceCount;
    }

    public BigDecimal getTotalOutstandingAmount() {
        return totalOutstandingAmount;
    }

    public BigDecimal getTotalBilledAmount() {
        return totalBilledAmount;
    }

    public BigDecimal getTotalCollectedAmount() {
        return totalCollectedAmount;
    }

    public long getTotalInvoiceCount() {
        return totalInvoiceCount;
    }

    public long getUnpaidInvoiceCount() {
        return unpaidInvoiceCount;
    }

    public long getPartiallyPaidInvoiceCount() {
        return partiallyPaidInvoiceCount;
    }

    public long getPaidInvoiceCount() {
        return paidInvoiceCount;
    }
}
