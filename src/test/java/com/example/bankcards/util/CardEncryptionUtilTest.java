package com.example.bankcards.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CardEncryptionUtilTest {
    
    @Test
    void testEncryptAndDecrypt() {
        String originalCardNumber = "1234567890123456";
        
        String encrypted = CardEncryptionUtil.encrypt(originalCardNumber);
        assertNotNull(encrypted);
        assertNotEquals(originalCardNumber, encrypted);
        
        String decrypted = CardEncryptionUtil.decrypt(encrypted);
        assertEquals(originalCardNumber, decrypted);
    }
    
    @Test
    void testEncrypt_DifferentCards() {
        String card1 = "1234567890123456";
        String card2 = "9876543210987654";
        
        String encrypted1 = CardEncryptionUtil.encrypt(card1);
        String encrypted2 = CardEncryptionUtil.encrypt(card2);
        
        assertNotEquals(encrypted1, encrypted2);
    }
    
    @Test
    void testMaskCardNumber_FullNumber() {
        String cardNumber = "1234567890123456";
        String masked = CardEncryptionUtil.maskCardNumber(cardNumber);
        
        assertEquals("**** **** **** 3456", masked);
    }
    
    @Test
    void testMaskCardNumber_ShortNumber() {
        String cardNumber = "123";
        String masked = CardEncryptionUtil.maskCardNumber(cardNumber);
        
        assertEquals("****", masked);
    }
    
    @Test
    void testMaskCardNumber_FourDigits() {
        String cardNumber = "1234";
        String masked = CardEncryptionUtil.maskCardNumber(cardNumber);
        
        assertEquals("**** **** **** 1234", masked);
    }
    
    @Test
    void testMaskCardNumber_Null() {
        String masked = CardEncryptionUtil.maskCardNumber(null);
        
        assertEquals("****", masked);
    }
    
    @Test
    void testMaskCardNumber_Empty() {
        String masked = CardEncryptionUtil.maskCardNumber("");
        
        assertEquals("****", masked);
    }
    
    @Test
    void testEncryptDecryptRoundTrip() {
        String[] testCards = {
            "1234567890123456",
            "9876543210987654",
            "1111222233334444",
            "5555666677778888"
        };
        
        for (String cardNumber : testCards) {
            String encrypted = CardEncryptionUtil.encrypt(cardNumber);
            String decrypted = CardEncryptionUtil.decrypt(encrypted);
            assertEquals(cardNumber, decrypted, "Card number should match after encrypt/decrypt: " + cardNumber);
        }
    }
}
