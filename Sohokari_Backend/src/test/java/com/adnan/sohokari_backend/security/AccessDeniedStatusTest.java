package com.adnan.sohokari_backend.security;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.controller.BookingController;
import com.adnan.sohokari_backend.service.BookingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BookingController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class AccessDeniedStatusTest {

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;
    @MockitoBean BookingService bookingService;

    @Test
    void customerCallingProviderOnlyEndpointGets403() throws Exception {
        mvc.perform(put("/api/v1/bookings/b1/accept")
                .header("Authorization", "Bearer " + jwt.generateToken("c@example.com", "CUSTOMER")))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.success").value(false))
            .andExpect(jsonPath("$.message").value("Access denied"));
        verifyNoInteractions(bookingService);
    }
}
