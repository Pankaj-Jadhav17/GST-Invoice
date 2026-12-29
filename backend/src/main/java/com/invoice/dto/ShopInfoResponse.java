package com.invoice.dto;

public class ShopInfoResponse {

    private String name;
    private String state;
    private String address;
    private String gstin;

    public ShopInfoResponse(String name, String state, String address, String gstin) {
        this.name = name;
        this.state = state;
        this.address = address;
        this.gstin = gstin;
    }

    public String getName() {
        return name;
    }

    public String getState() {
        return state;
    }

    public String getAddress() {
        return address;
    }

    public String getGstin() {
        return gstin;
    }
}
