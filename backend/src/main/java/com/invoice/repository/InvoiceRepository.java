package com.invoice.repository;

import com.invoice.entity.Invoice;
import com.invoice.enums.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    @EntityGraph(attributePaths = {"client"})
    List<Invoice> findAllByOrderByIdDesc();

    @EntityGraph(attributePaths = {"client"})
    List<Invoice> findByPaymentStatusOrderByIdDesc(PaymentStatus status);

    @EntityGraph(attributePaths = {"client", "items"})
    Optional<Invoice> findWithDetailsById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Invoice i WHERE i.id = :id")
    Optional<Invoice> findByIdForUpdate(@Param("id") Long id);

    boolean existsByInvoiceNumber(String invoiceNumber);

    long countByPaymentStatus(PaymentStatus status);

    @Query("SELECT COALESCE(SUM(i.balance), 0) FROM Invoice i")
    BigDecimal sumTotalOutstanding();

    @Query("SELECT COALESCE(SUM(i.grandTotal), 0) FROM Invoice i")
    BigDecimal sumGrandTotal();

    @Query("SELECT COALESCE(SUM(i.totalPaid), 0) FROM Invoice i")
    BigDecimal sumTotalPaid();

    @Query("SELECT COUNT(i) FROM Invoice i WHERE i.client.id = :clientId")
    long countByClientId(@Param("clientId") Long clientId);

    @Query("SELECT i.invoiceNumber FROM Invoice i WHERE i.invoiceNumber LIKE :prefix ORDER BY i.invoiceNumber DESC")
    List<String> findInvoiceNumbersByPrefixOrderByDesc(@Param("prefix") String prefix);
}
