package com.invoice.service;

import com.invoice.dto.ClientRequest;
import com.invoice.dto.ClientResponse;
import com.invoice.entity.Client;
import com.invoice.exception.BadRequestException;
import com.invoice.exception.ResourceNotFoundException;
import com.invoice.repository.ClientRepository;
import com.invoice.repository.InvoiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ClientService {

    private final ClientRepository clientRepository;
    private final InvoiceRepository invoiceRepository;

    public ClientService(ClientRepository clientRepository, InvoiceRepository invoiceRepository) {
        this.clientRepository = clientRepository;
        this.invoiceRepository = invoiceRepository;
    }

    @Transactional
    public ClientResponse createClient(ClientRequest request) {
        String name = normalize(request.getCustomerName(), "Customer name is required.");
        String state = normalize(request.getCustomerState(), "Customer state is required.");

        Client client = new Client(name, state);
        Client saved = clientRepository.save(client);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ClientResponse> getAllClients() {
        return clientRepository.findAllByOrderByCustomerNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClientResponse getClientById(Long id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Client not found with id: " + id));
        return toResponse(client);
    }

    @Transactional
    public Client resolveClient(Long clientId, String customerName, String customerState) {
        if (clientId != null) {
            return clientRepository.findById(clientId)
                    .orElseThrow(() -> new ResourceNotFoundException("Client not found with id: " + clientId));
        }

        String name = normalize(customerName, "Customer name is required.");
        String state = normalize(customerState, "Customer state is required.");

        return clientRepository
                .findFirstByCustomerNameIgnoreCaseAndCustomerStateIgnoreCase(name, state)
                .orElseGet(() -> clientRepository.save(new Client(name, state)));
    }

    private String normalize(String value, String errorMessage) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException(errorMessage);
        }
        return value.trim();
    }

    private ClientResponse toResponse(Client client) {
        long invoiceCount = invoiceRepository.countByClientId(client.getId());
        return new ClientResponse(
                client.getId(),
                client.getCustomerName(),
                client.getCustomerState(),
                client.getCreatedAt(),
                invoiceCount
        );
    }
}
