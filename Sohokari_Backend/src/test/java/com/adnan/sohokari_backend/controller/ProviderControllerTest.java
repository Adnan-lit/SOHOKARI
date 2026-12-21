package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.dto.response.ProviderProfileResponse;
import com.adnan.sohokari_backend.exception.ResourceNotFoundException;
import com.adnan.sohokari_backend.security.JwtUtil;
import com.adnan.sohokari_backend.service.LocationService;
import com.adnan.sohokari_backend.service.ProviderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProviderController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class ProviderControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean ProviderService providerService;
    @MockitoBean LocationService locationService;

    @Test
    void anonymousReadsPublicProfile() throws Exception {
        ProviderProfileResponse profile = new ProviderProfileResponse();
        profile.setProviderId("p1");
        profile.setName("Karim");
        when(providerService.getPublicProfile("p1")).thenReturn(profile);

        mvc.perform(get("/api/v1/providers/p1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Karim"));
        verify(providerService).getPublicProfile("p1");
    }

    @Test
    void missingProviderIs404() throws Exception {
        when(providerService.getPublicProfile("missing"))
                .thenThrow(new ResourceNotFoundException("Provider not found"));

        mvc.perform(get("/api/v1/providers/missing"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Provider not found"));
    }
}
