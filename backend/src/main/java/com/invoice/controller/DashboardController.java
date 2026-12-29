package com.invoice.controller;

import com.invoice.dto.DashboardSummaryResponse;
import com.invoice.dto.ShopInfoResponse;
import com.invoice.service.DashboardService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;
    private final String shopName;
    private final String shopState;
    private final String shopAddress;
    private final String shopGstin;

    public DashboardController(
            DashboardService dashboardService,
            @Value("${app.shop.name:Pankaj Business Supplies}") String shopName,
            @Value("${app.shop.state:Maharashtra}") String shopState,
            @Value("${app.shop.address:Pune, Maharashtra, India}") String shopAddress,
            @Value("${app.shop.gstin:27AABCA1234F1Z5}") String shopGstin) {
        this.dashboardService = dashboardService;
        this.shopName = shopName;
        this.shopState = shopState;
        this.shopAddress = shopAddress;
        this.shopGstin = shopGstin;
    }

    @GetMapping("/dashboard/summary")
    public ResponseEntity<DashboardSummaryResponse> getSummary() {
        return ResponseEntity.ok(dashboardService.getSummary());
    }

    @GetMapping("/settings/shop")
    public ResponseEntity<ShopInfoResponse> getShopInfo() {
        return ResponseEntity.ok(new ShopInfoResponse(shopName, shopState, shopAddress, shopGstin));
    }
}
