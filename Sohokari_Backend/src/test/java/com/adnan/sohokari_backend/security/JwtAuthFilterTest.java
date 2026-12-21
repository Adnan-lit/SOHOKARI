package com.adnan.sohokari_backend.security;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.controller.UserController;
import com.adnan.sohokari_backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class JwtAuthFilterTest {

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;
    @MockitoBean UserService userService;

    @Test
    void refreshTokenIsNotABearerToken() throws Exception {
        mvc.perform(get("/api/v1/users/me/location")
                        .header("Authorization", "Bearer " + jwt.generateRefreshToken("c@example.com")))
                .andExpect(status().isForbidden());
        verifyNoInteractions(userService);
    }

    @Test
    void accessTokenIsAccepted() throws Exception {
        mvc.perform(get("/api/v1/users/me/location")
                        .header("Authorization", "Bearer " + jwt.generateToken("c@example.com", "CUSTOMER")))
                .andExpect(status().isOk());
        verify(userService).getLocation("c@example.com");
    }
}
