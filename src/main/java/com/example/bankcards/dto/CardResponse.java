package com.example.bankcards.dto;

import com.example.bankcards.entity.Card;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CardResponse {
    private Long id;
    private String maskedCardNumber;
    private String cardholderName;
    private LocalDate expiryDate;
    private Card.CardStatus status;
    private BigDecimal balance;
    private Long ownerId;
    private String ownerUsername;
}
