package com.group6.loanmanagement.service;

import com.group6.loanmanagement.dto.CustomerRequest;
import com.group6.loanmanagement.dto.CustomerResponse;
import com.group6.loanmanagement.entity.Customer;
import com.group6.loanmanagement.repository.CustomerRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final com.group6.loanmanagement.repository.LoanRepository loanRepository;

    public CustomerService(
            CustomerRepository customerRepository,
            com.group6.loanmanagement.repository.LoanRepository loanRepository) {
        this.customerRepository = customerRepository;
        this.loanRepository = loanRepository;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getAllCustomers() {
        return customerRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(UUID id) {
        return toResponse(findCustomer(id));
    }

    @Transactional
    public CustomerResponse createCustomer(CustomerRequest request) {
        String email = normalize(request.getEmail());
        if (customerRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Customer email already exists");
        }

        Customer customer = new Customer();
        applyRequest(customer, request, email);
        return toResponse(customerRepository.save(customer));
    }

    @Transactional
    public CustomerResponse updateCustomer(UUID id, CustomerRequest request) {
        Customer customer = findCustomer(id);
        String email = normalize(request.getEmail());
        if (customerRepository.existsByEmailAndIdNot(email, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Customer email already exists");
        }

        applyRequest(customer, request, email);
        return toResponse(customerRepository.save(customer));
    }

    @Transactional
    public void deleteCustomer(UUID id) {
        Customer customer =
                customerRepository
                        .findLockedById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Customer not found"));
        if (loanRepository.existsByCustomerId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Customer has loan history and cannot be deleted");
        }
        if (customer.getUser() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Registered customer accounts cannot be deleted from customer management");
        }
        customerRepository.delete(customer);
    }

    private Customer findCustomer(UUID id) {
        return customerRepository
                .findById(id)
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND, "Customer not found"));
    }

    private void applyRequest(Customer customer, CustomerRequest request, String email) {
        customer.setFullName(request.getFullName().trim());
        if (customer.getUser() != null) {
            customer.getUser().setFullName(customer.getFullName());
        }
        customer.setGender(request.getGender().trim());
        customer.setEmail(email);
        customer.setPhoneNumber(request.getPhoneNumber().trim());
        customer.setAddress(request.getAddress().trim());
        customer.setJob(request.getJob().trim());
        customer.setMonthlyIncome(request.getMonthlyIncome());
    }

    private String normalize(String value) {
        return value == null ? null : value.trim().toLowerCase(java.util.Locale.ROOT);
    }

    private CustomerResponse toResponse(Customer customer) {
        return new CustomerResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getGender(),
                customer.getEmail(),
                customer.getPhoneNumber(),
                customer.getAddress(),
                customer.getJob(),
                customer.getMonthlyIncome(),
                customer.getCreatedAt());
    }
}
