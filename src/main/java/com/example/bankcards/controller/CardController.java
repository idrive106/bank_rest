package com.example.bankcards.controller;

import com.example.bankcards.dto.CardRequest;
import com.example.bankcards.dto.CardResponse;
import com.example.bankcards.dto.TransferRequest;
import com.example.bankcards.entity.Card.CardStatus;
import com.example.bankcards.service.CardService;
import com.example.bankcards.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cards")
@RequiredArgsConstructor
@Tag(name = "Карты", description = "API для управления банковскими картами")
@SecurityRequirement(name = "bearerAuth")
public class CardController {
    private final CardService cardService;
    private final UserService userService;
    
    @PostMapping
    @Operation(summary = "Создать карту", description = "Создание новой банковской карты")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<CardResponse> createCard(
            @Valid @RequestBody CardRequest request,
            @RequestParam(required = false) Long ownerId,
            Authentication authentication) {
        Long userId = (ownerId != null) ? ownerId : getUserIdFromAuthentication(authentication);
        CardResponse response = cardService.createCard(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @GetMapping("/{id}")
    @Operation(summary = "Получить карту по ID", description = "Получение информации о карте по её идентификатору")
    public ResponseEntity<CardResponse> getCardById(@PathVariable Long id, Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ADMIN"));
        CardResponse response = cardService.getCardById(id, userId, isAdmin);
        return ResponseEntity.ok(response);
    }
    
    @GetMapping
    @Operation(summary = "Получить список карт", description = "Получение списка карт с фильтрацией и пагинацией")
    public ResponseEntity<Page<CardResponse>> getCards(
            @RequestParam(required = false) CardStatus status,
            @RequestParam(required = false) String cardholderName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ADMIN"));
        
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));
        Page<CardResponse> cards = cardService.getUserCards(userId, status, cardholderName, pageable, isAdmin);
        return ResponseEntity.ok(cards);
    }
    
    @PutMapping("/{id}/status")
    @Operation(summary = "Изменить статус карты", description = "Изменение статуса карты (активна, заблокирована)")
    public ResponseEntity<CardResponse> updateCardStatus(
            @PathVariable Long id,
            @RequestParam CardStatus status,
            Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ADMIN"));
        CardResponse response = cardService.updateCardStatus(id, status, userId, isAdmin);
        return ResponseEntity.ok(response);
    }
    
    @DeleteMapping("/{id}")
    @Operation(summary = "Удалить карту", description = "Удаление карты (только для администратора)")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> deleteCard(@PathVariable Long id) {
        cardService.deleteCard(id, null, true);
        return ResponseEntity.noContent().build();
    }
    
    @PostMapping("/transfer")
    @Operation(summary = "Перевод между своими картами", description = "Перевод средств между картами одного пользователя")
    @PreAuthorize("hasAuthority('USER')")
    public ResponseEntity<String> transfer(@Valid @RequestBody TransferRequest request, Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        cardService.transferBetweenOwnCards(request.getFromCardId(), request.getToCardId(), request.getAmount(), userId);
        return ResponseEntity.ok("Перевод выполнен успешно");
    }
    
    private Long getUserIdFromAuthentication(Authentication authentication) {
        String username = authentication.getName();
        return userService.getUserByUsername(username).getId();
    }
}
