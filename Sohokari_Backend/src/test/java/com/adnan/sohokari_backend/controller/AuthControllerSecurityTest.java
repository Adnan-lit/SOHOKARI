package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.security.JwtUtil;
import com.adnan.sohokari_backend.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class AuthControllerSecurityTest {

    private static final String BODY = """
            {"name":"Second Admin","email":"admin2@example.com","password":"Str0ngPass1","phone":"01712345678"}
            """;

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;
    @MockitoBean AuthService authService;

    @Test
    void customerCannotRegisterAdmin() throws Exception {
        mvc.perform(registerAdmin().header("Authorization", bearer("CUSTOMER")))
                .andExpect(status().isForbidden());
        verify(authService, never()).registerAdmin(any());
    }

    @Test
    void providerCannotRegisterAdmin() throws Exception {
        mvc.perform(registerAdmin().header("Authorization", bearer("PROVIDER")))
                .andExpect(status().isForbidden());
        verify(authService, never()).registerAdmin(any());
    }

    @Test
    void anonymousCannotRegisterAdmin() throws Exception {
        mvc.perform(registerAdmin())
                .andExpect(status().isForbidden());
        verify(authService, never()).registerAdmin(any());
    }

    @Test
    void adminCanRegisterAdmin() throws Exception {
        mvc.perform(registerAdmin().header("Authorization", bearer("ADMIN")))
                .andExpect(status().isOk());
        verify(authService).registerAdmin(any());
    }

    @Test
    void customerSignUpStaysPublic() throws Exception {
        mvc.perform(post("/api/v1/auth/register/customer")
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk());
        verify(authService).registerCustomer(any());
    }

    private static MockHttpServletRequestBuilder registerAdmin() {
        return post("/api/v1/auth/register/admin")
                .contentType(MediaType.APPLICATION_JSON).content(BODY);
    }

    private String bearer(String role) {
        return "Bearer " + jwt.generateToken(role.toLowerCase() + "@example.com", role);
    }
}
