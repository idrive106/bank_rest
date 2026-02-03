package com.example.bankcards.service;

import com.example.bankcards.dto.CardRequest;
import com.example.bankcards.dto.CardResponse;
import com.example.bankcards.entity.Card;
import com.example.bankcards.entity.Card.CardStatus;
import com.example.bankcards.entity.User;
import com.example.bankcards.exception.BadRequestException;
import com.example.bankcards.exception.ResourceNotFoundException;
import com.example.bankcards.exception.UnauthorizedException;
import com.example.bankcards.repository.CardRepository;
import com.example.bankcards.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CardServiceTest {
    
    @Mock
    private CardRepository cardRepository;
    
    @Mock
    private UserRepository userRepository;
    
    @InjectMocks
    private CardService cardService;
    
    private User testUser;
    private Card testCard;
    private CardRequest cardRequest;
    
    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setUsername("testuser");
        testUser.setEmail("test@example.com");
        
        testCard = new Card();
        testCard.setId(1L);
        testCard.setEncryptedCardNumber("encrypted1234567890123456");
        testCard.setCardholderName("IVAN IVANOV");
        testCard.setExpiryDate(LocalDate.now().plusYears(2));
        testCard.setStatus(CardStatus.ACTIVE);
        testCard.setBalance(new BigDecimal("1000.00"));
        testCard.setOwner(testUser);
        
        cardRequest = new CardRequest();
        cardRequest.setCardNumber("1234567890123456");
        cardRequest.setCardholderName("IVAN IVANOV");
        cardRequest.setExpiryDate(LocalDate.now().plusYears(2));
        cardRequest.setBalance(new BigDecimal("1000.00"));
    }
    
    @Test
    void testCreateCard_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(cardRepository.findByOwnerId(1L)).thenReturn(new ArrayList<>());
        
        Card savedCard = new Card();
        savedCard.setId(1L);
        savedCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt(cardRequest.getCardNumber()));
        savedCard.setCardholderName(cardRequest.getCardholderName());
        savedCard.setExpiryDate(cardRequest.getExpiryDate());
        savedCard.setStatus(CardStatus.ACTIVE);
        savedCard.setBalance(cardRequest.getBalance());
        savedCard.setOwner(testUser);
        
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> {
            Card card = invocation.getArgument(0);
            card.setId(1L);
            return card;
        });
        
        CardResponse response = cardService.createCard(cardRequest, 1L);
        
        assertNotNull(response);
        assertEquals("IVAN IVANOV", response.getCardholderName());
        assertEquals(CardStatus.ACTIVE, response.getStatus());
        verify(cardRepository, times(1)).save(any(Card.class));
    }
    
    @Test
    void testCreateCard_UserNotFound() {
        when(userRepository.findById(1L)).thenReturn(Optional.empty());
        
        assertThrows(ResourceNotFoundException.class, () -> {
            cardService.createCard(cardRequest, 1L);
        });
    }
    
    @Test
    void testCreateCard_DuplicateCardNumber() {
        Card existingCard = new Card();
        existingCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt(cardRequest.getCardNumber()));
        existingCard.setOwner(testUser);
        
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(cardRepository.findByOwnerId(1L)).thenReturn(List.of(existingCard));
        
        assertThrows(BadRequestException.class, () -> {
            cardService.createCard(cardRequest, 1L);
        });
    }
    
    @Test
    void testGetCardById_Success() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        
        CardResponse response = cardService.getCardById(1L, 1L, false);
        
        assertNotNull(response);
        assertEquals(1L, response.getId());
    }
    
    @Test
    void testGetCardById_Unauthorized() {
        User otherUser = new User();
        otherUser.setId(2L);
        testCard.setOwner(otherUser);
        
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        
        assertThrows(UnauthorizedException.class, () -> {
            cardService.getCardById(1L, 1L, false);
        });
    }
    
    @Test
    void testGetCardById_NotFound() {
        when(cardRepository.findById(1L)).thenReturn(Optional.empty());
        
        assertThrows(ResourceNotFoundException.class, () -> {
            cardService.getCardById(1L, 1L, false);
        });
    }
    
    @Test
    void testGetUserCards_WithFilters() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        Pageable pageable = PageRequest.of(0, 10);
        Page<Card> cardPage = new PageImpl<>(List.of(testCard), pageable, 1);
        
        when(cardRepository.findAll(pageable))
                .thenReturn(cardPage);
        
        Page<CardResponse> result = cardService.getUserCards(1L, CardStatus.ACTIVE, "IVAN", null, pageable, false);
        
        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
    }
    
    @Test
    void testUpdateCardStatus_Success() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> invocation.getArgument(0));
        
        CardResponse response = cardService.updateCardStatus(1L, CardStatus.BLOCKED, 1L, false);
        
        assertNotNull(response);
        verify(cardRepository, times(1)).save(any(Card.class));
    }
    
    @Test
    void testUpdateCardStatus_UserCanOnlyBlock() {
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        
        assertThrows(BadRequestException.class, () -> {
            cardService.updateCardStatus(1L, CardStatus.ACTIVE, 1L, false);
        });
    }
    
    @Test
    void testDeleteCard_AdminOnly() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        
        assertThrows(UnauthorizedException.class, () -> {
            cardService.deleteCard(1L, 1L, false);
        });
    }
    
    @Test
    void testDeleteCard_Success() {
        when(cardRepository.findById(1L)).thenReturn(Optional.of(testCard));
        doNothing().when(cardRepository).delete(testCard);
        
        cardService.deleteCard(1L, null, true);
        
        verify(cardRepository, times(1)).delete(testCard);
    }
    
    @Test
    void testGetCardsForTransfer_Admin() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        Pageable pageable = PageRequest.of(0, 10);
        Page<Card> cardPage = new PageImpl<>(List.of(testCard), pageable, 1);
        
        when(cardRepository.findAll(pageable)).thenReturn(cardPage);
        
        Page<CardResponse> result = cardService.getCardsForTransfer(1L, pageable, true); // isAdmin = true
        
        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
        verify(cardRepository, times(1)).findAll(pageable);
    }
    
    @Test
    void testGetCardsForTransfer_NonAdmin() {
        testCard.setEncryptedCardNumber(com.example.bankcards.util.CardEncryptionUtil.encrypt("1234567890123456"));
        Pageable pageable = PageRequest.of(0, 10);
        Page<Card> cardPage = new PageImpl<>(List.of(testCard), pageable, 1);
        
        when(cardRepository.findAll(pageable)).thenReturn(cardPage);
        
        Page<CardResponse> result = cardService.getCardsForTransfer(1L, pageable, false); // isAdmin = false
        
        assertNotNull(result);
        assertEquals(1, result.getTotalElements());
        verify(cardRepository, times(1)).findAll(pageable);
    }
    
    @Test
    void testTransferToAnyCard_Success() {
        Card fromCard = new Card();
        fromCard.setId(1L);
        fromCard.setOwner(testUser);
        fromCard.setStatus(CardStatus.ACTIVE);
        fromCard.setBalance(new BigDecimal("1000.00"));
        
        Card toCard = new Card();
        toCard.setId(2L);
        toCard.setOwner(testUser);
        toCard.setStatus(CardStatus.ACTIVE);
        toCard.setBalance(new BigDecimal("500.00"));
        
        when(cardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(fromCard));
        when(cardRepository.findById(2L)).thenReturn(Optional.of(toCard));
        when(cardRepository.save(any(Card.class))).thenReturn(fromCard, toCard);
        
        cardService.transferToAnyCard(1L, 2L, new BigDecimal("100.00"), 1L);
        
        verify(cardRepository, times(2)).save(any(Card.class));
        assertEquals(new BigDecimal("900.00"), fromCard.getBalance());
        assertEquals(new BigDecimal("600.00"), toCard.getBalance());
    }
    
    @Test
    void testTransferToAnyCard_InsufficientFunds() {
        Card fromCard = new Card();
        fromCard.setId(1L);
        fromCard.setOwner(testUser);
        fromCard.setStatus(CardStatus.ACTIVE);
        fromCard.setBalance(new BigDecimal("50.00"));
        
        Card toCard = new Card();
        toCard.setId(2L);
        toCard.setOwner(testUser);
        toCard.setStatus(CardStatus.ACTIVE);
        toCard.setBalance(new BigDecimal("500.00"));
        
        when(cardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(fromCard));
        when(cardRepository.findById(2L)).thenReturn(Optional.of(toCard));
        
        assertThrows(BadRequestException.class, () -> {
            cardService.transferToAnyCard(1L, 2L, new BigDecimal("100.00"), 1L);
        });
    }
    
    @Test
    void testTransferToAnyCard_SameCard() {
        assertThrows(BadRequestException.class, () -> {
            cardService.transferToAnyCard(1L, 1L, new BigDecimal("100.00"), 1L);
        });
    }
    
    @Test
    void testTransferToAnyCard_CardNotFound() {
        when(cardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.empty());
        
        assertThrows(ResourceNotFoundException.class, () -> {
            cardService.transferToAnyCard(1L, 2L, new BigDecimal("100.00"), 1L);
        });
    }
    
    @Test
    void testTransferToAnyCard_FromCardNotActive() {
        Card fromCard = new Card();
        fromCard.setId(1L);
        fromCard.setOwner(testUser);
        fromCard.setStatus(CardStatus.BLOCKED); // Не активна
        fromCard.setBalance(new BigDecimal("1000.00"));
        
        Card toCard = new Card();
        toCard.setId(2L);
        toCard.setOwner(testUser);
        toCard.setStatus(CardStatus.ACTIVE);
        toCard.setBalance(new BigDecimal("500.00"));
        
        when(cardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(fromCard));
        when(cardRepository.findById(2L)).thenReturn(Optional.of(toCard));
        
        assertThrows(BadRequestException.class, () -> {
            cardService.transferToAnyCard(1L, 2L, new BigDecimal("100.00"), 1L);
        });
    }
    
    @Test
    void testTransferToAnyCard_ToCardNotActive() {
        Card fromCard = new Card();
        fromCard.setId(1L);
        fromCard.setOwner(testUser);
        fromCard.setStatus(CardStatus.ACTIVE);
        fromCard.setBalance(new BigDecimal("1000.00"));
        
        Card toCard = new Card();
        toCard.setId(2L);
        toCard.setOwner(testUser);
        toCard.setStatus(CardStatus.BLOCKED); // Не активна
        toCard.setBalance(new BigDecimal("500.00"));
        
        when(cardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(fromCard));
        when(cardRepository.findById(2L)).thenReturn(Optional.of(toCard));
        
        assertThrows(BadRequestException.class, () -> {
            cardService.transferToAnyCard(1L, 2L, new BigDecimal("100.00"), 1L);
        });
    }
}
