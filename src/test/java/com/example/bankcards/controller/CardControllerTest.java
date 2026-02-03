package com.example.bankcards.controller;

import com.example.bankcards.dto.CardRequest;
import com.example.bankcards.dto.CardResponse;
import com.example.bankcards.dto.TransferRequest;
import com.example.bankcards.entity.Card.CardStatus;
import com.example.bankcards.entity.User;
import com.example.bankcards.service.CardService;
import com.example.bankcards.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "jwt.secret=testSecretKeyForJWTTokenGeneration12345678901234567890",
    "jwt.expiration=86400000",
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.liquibase.enabled=false"
})
class CardControllerTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @MockBean
    private CardService cardService;
    
    @MockBean
    private UserService userService;
    
    @Autowired
    private ObjectMapper objectMapper;
    
    @BeforeEach
    void setUp() {
        reset(cardService, userService);
    }
    
    @Test
    @WithMockUser(authorities = "ADMIN", username = "admin")
    void testCreateCard_Success() throws Exception {
        CardRequest cardRequest = new CardRequest();
        cardRequest.setCardNumber("1234567890123456");
        cardRequest.setCardholderName("IVAN IVANOV");
        cardRequest.setExpiryDate(LocalDate.now().plusYears(2));
        cardRequest.setBalance(new BigDecimal("1000.00"));
        
        CardResponse cardResponse = new CardResponse();
        cardResponse.setId(1L);
        cardResponse.setMaskedCardNumber("**** **** **** 3456");
        cardResponse.setCardholderName("IVAN IVANOV");
        cardResponse.setStatus(CardStatus.ACTIVE);
        
        User user = new User();
        user.setId(1L);
        user.setUsername("admin");
        
        when(userService.getUserByUsername("admin")).thenReturn(user);
        when(cardService.createCard(any(CardRequest.class), eq(1L))).thenReturn(cardResponse);
        
        mockMvc.perform(post("/api/cards")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(cardRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.cardholderName").value("IVAN IVANOV"));
    }
    
    @Test
    @WithMockUser(roles = "USER", username = "user")
    void testGetCards_Success() throws Exception {
        CardResponse cardResponse = new CardResponse();
        cardResponse.setId(1L);
        cardResponse.setMaskedCardNumber("**** **** **** 3456");
        cardResponse.setCardholderName("IVAN IVANOV");
        
        Page<CardResponse> cardPage = new PageImpl<>(List.of(cardResponse), PageRequest.of(0, 10), 1);
        
        User user = new User();
        user.setId(1L);
        user.setUsername("user");
        
        when(userService.getUserByUsername("user")).thenReturn(user);
        when(cardService.getUserCards(eq(1L), isNull(), isNull(), eq(1L), any(), eq(false))).thenReturn(cardPage);
        
        mockMvc.perform(get("/api/cards")
                .param("page", "0")
                .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").value(1));
    }
    
    @Test
    @WithMockUser(roles = "USER", username = "user")
    void testGetCardById_Success() throws Exception {
        CardResponse cardResponse = new CardResponse();
        cardResponse.setId(1L);
        cardResponse.setMaskedCardNumber("**** **** **** 3456");
        cardResponse.setCardholderName("IVAN IVANOV");
        
        User user = new User();
        user.setId(1L);
        user.setUsername("user");
        
        when(userService.getUserByUsername("user")).thenReturn(user);
        when(cardService.getCardById(1L, 1L, false)).thenReturn(cardResponse);
        
        mockMvc.perform(get("/api/cards/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.cardholderName").value("IVAN IVANOV"));
    }
    
    @Test
    @WithMockUser(roles = "USER", username = "user")
    void testUpdateCardStatus_Success() throws Exception {
        CardResponse cardResponse = new CardResponse();
        cardResponse.setId(1L);
        cardResponse.setStatus(CardStatus.BLOCKED);
        
        User user = new User();
        user.setId(1L);
        user.setUsername("user");
        
        when(userService.getUserByUsername("user")).thenReturn(user);
        when(cardService.updateCardStatus(1L, CardStatus.BLOCKED, 1L, false)).thenReturn(cardResponse);
        
        mockMvc.perform(put("/api/cards/1/status")
                .param("status", "BLOCKED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BLOCKED"));
    }
    
    @Test
    @WithMockUser(authorities = "ADMIN", username = "admin")
    void testDeleteCard_Success() throws Exception {
        User admin = new User();
        admin.setId(1L);
        admin.setUsername("admin");
        
        when(userService.getUserByUsername("admin")).thenReturn(admin);
        doNothing().when(cardService).deleteCard(1L, 1L, true);
        
        mockMvc.perform(delete("/api/cards/1"))
                .andExpect(status().isNoContent());
    }
    
    @Test
    @WithMockUser(authorities = "USER", username = "user")
    void testTransferToAnyCard_Success() throws Exception {
        TransferRequest transferRequest = new TransferRequest();
        transferRequest.setFromCardId(1L);
        transferRequest.setToCardId(2L);
        transferRequest.setAmount(new BigDecimal("100.00"));
        
        User user = new User();
        user.setId(1L);
        user.setUsername("user");
        
        when(userService.getUserByUsername("user")).thenReturn(user);
        doNothing().when(cardService).transferToAnyCard(anyLong(), anyLong(), any(), eq(1L));
        
        mockMvc.perform(post("/api/cards/transfer-to-card")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(transferRequest)))
                .andExpect(status().isOk());
    }
}
