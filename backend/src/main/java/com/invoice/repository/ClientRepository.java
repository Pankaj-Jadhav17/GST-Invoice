package com.invoice.repository;

import com.invoice.entity.Client;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClientRepository extends JpaRepository<Client, Long> {

    Optional<Client> findFirstByCustomerNameIgnoreCaseAndCustomerStateIgnoreCase(
            String customerName, String customerState);

    List<Client> findAllByOrderByCustomerNameAsc();
}
