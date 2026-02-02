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
import com.example.bankcards.util.CardEncryptionUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CardService {
    private final CardRepository cardRepository;
    private final UserRepository userRepository;
    
    @Transactional
    public CardResponse createCard(CardRequest request, Long ownerId) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: " + ownerId));
        
        String encryptedCardNumber = CardEncryptionUtil.encrypt(request.getCardNumber());
        
        // Проверка на дубликат
        List<Card> existingCards = cardRepository.findByOwnerId(ownerId);
        for (Card card : existingCards) {
            String decrypted = CardEncryptionUtil.decrypt(card.getEncryptedCardNumber());
            if (decrypted.equals(request.getCardNumber())) {
                throw new BadRequestException("Карта с таким номером уже существует");
            }
        }
        
        Card card = new Card();
        card.setEncryptedCardNumber(encryptedCardNumber);
        card.setCardholderName(request.getCardholderName());
        card.setExpiryDate(request.getExpiryDate());
        card.setStatus(CardStatus.ACTIVE);
        card.setBalance(request.getBalance() != null ? request.getBalance() : java.math.BigDecimal.ZERO);
        card.setOwner(owner);
        
        // Проверка срока действия
        if (card.getExpiryDate().isBefore(LocalDate.now())) {
            card.setStatus(CardStatus.EXPIRED);
        }
        
        Card savedCard = cardRepository.save(card);
        return mapToResponse(savedCard);
    }
    
    public CardResponse getCardById(Long id, Long userId, boolean isAdmin) {
        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Карта не найдена: " + id));
        
        if (!isAdmin && !card.getOwner().getId().equals(userId)) {
            throw new UnauthorizedException("Нет доступа к этой карте");
        }
        
        return mapToResponse(card);
    }
    
    public Page<CardResponse> getUserCards(Long userId, CardStatus status, String cardholderName, Pageable pageable, boolean isAdmin) {
        Page<Card> cards;
        if (isAdmin) {
            if (status != null) {
                cards = cardRepository.findAllByStatus(status, pageable);
            } else {
                cards = cardRepository.findAll(pageable);
            }
        } else {
            cards = cardRepository.findByOwnerIdWithFilters(userId, status, cardholderName, pageable);
        }
        
        return cards.map(this::mapToResponse);
    }
    
    @Transactional
    public CardResponse updateCardStatus(Long id, CardStatus status, Long userId, boolean isAdmin) {
        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Карта не найдена: " + id));
        
        if (!isAdmin && !card.getOwner().getId().equals(userId)) {
            throw new UnauthorizedException("Нет доступа к этой карте");
        }
        
        if (!isAdmin && status != CardStatus.BLOCKED) {
            throw new BadRequestException("Пользователь может только блокировать карту");
        }
        
        // Проверка срока действия
        if (card.getExpiryDate().isBefore(LocalDate.now())) {
            card.setStatus(CardStatus.EXPIRED);
        } else {
            card.setStatus(status);
        }
        
        Card savedCard = cardRepository.save(card);
        return mapToResponse(savedCard);
    }
    
    @Transactional
    public void deleteCard(Long id, Long userId, boolean isAdmin) {
        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Карта не найдена: " + id));
        
        if (!isAdmin) {
            throw new UnauthorizedException("Только администратор может удалять карты");
        }
        
        cardRepository.delete(card);
    }
    
    @Transactional
    public void transferBetweenOwnCards(Long fromCardId, Long toCardId, java.math.BigDecimal amount, Long userId) {
        if (fromCardId.equals(toCardId)) {
            throw new BadRequestException("Нельзя переводить на ту же карту");
        }
        
        Card fromCard = cardRepository.findByIdAndOwnerId(fromCardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Карта отправителя не найдена или не принадлежит вам"));
        
        Card toCard = cardRepository.findByIdAndOwnerId(toCardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Карта получателя не найдена или не принадлежит вам"));
        
        if (fromCard.getStatus() != CardStatus.ACTIVE) {
            throw new BadRequestException("Карта отправителя не активна");
        }
        
        if (toCard.getStatus() != CardStatus.ACTIVE) {
            throw new BadRequestException("Карта получателя не активна");
        }
        
        if (fromCard.getBalance().compareTo(amount) < 0) {
            throw new BadRequestException("Недостаточно средств на карте");
        }
        
        fromCard.setBalance(fromCard.getBalance().subtract(amount));
        toCard.setBalance(toCard.getBalance().add(amount));
        
        cardRepository.save(fromCard);
        cardRepository.save(toCard);
    }
    
    private CardResponse mapToResponse(Card card) {
        String decrypted = CardEncryptionUtil.decrypt(card.getEncryptedCardNumber());
        String masked = CardEncryptionUtil.maskCardNumber(decrypted);
        
        CardResponse response = new CardResponse();
        response.setId(card.getId());
        response.setMaskedCardNumber(masked);
        response.setCardholderName(card.getCardholderName());
        response.setExpiryDate(card.getExpiryDate());
        response.setStatus(card.getStatus());
        response.setBalance(card.getBalance());
        response.setOwnerId(card.getOwner().getId());
        response.setOwnerUsername(card.getOwner().getUsername());
        return response;
    }
}
