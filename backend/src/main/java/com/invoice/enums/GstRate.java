package com.invoice.enums;

import java.util.Set;

public final class GstRate {

    public static final Set<Integer> ALLOWED_RATES = Set.of(0, 5, 18, 40);

    private GstRate() {
    }

    public static boolean isValid(Integer rate) {
        return rate != null && ALLOWED_RATES.contains(rate);
    }
}
