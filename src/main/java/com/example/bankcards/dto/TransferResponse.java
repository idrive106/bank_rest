package com.example.bankcards.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TransferResponse {
    private Long id;
    private Long fromCardId;
    private String fromCardMaskedNumber;
    private Long toCardId;
    private String toCardMaskedNumber;
    private BigDecimal amount;
    private LocalDateTime timestamp;
    private String status;
}
