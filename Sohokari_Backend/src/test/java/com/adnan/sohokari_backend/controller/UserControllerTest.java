package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.config.SecurityConfig;
import com.adnan.sohokari_backend.dto.response.UserProfileResponse;
import com.adnan.sohokari_backend.security.JwtUtil;
import com.adnan.sohokari_backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import({SecurityConfig.class, JwtUtil.class})
class UserControllerTest {

    @Autowired MockMvc mvc;
    @Autowired JwtUtil jwt;
    @MockitoBean UserService userService;

    @Test
    void getMeReturnsProfile() throws Exception {
        when(userService.getMe("c@example.com")).thenReturn(profile("Rahim", null));

        mvc.perform(get("/api/v1/users/me").header("Authorization", customer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("c@example.com"))
                .andExpect(jsonPath("$.data.name").value("Rahim"));
    }

    @Test
    void photoOnlyUpdateIsAccepted() throws Exception {
        when(userService.updateProfile(eq("c@example.com"), any()))
                .thenReturn(profile("Rahim", "/uploads/a.jpg"));

        mvc.perform(putProfile("{\"profilePhoto\":\"/uploads/a.jpg\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.profilePhoto").value("/uploads/a.jpg"));
    }

    @Test
    void blankNameIsRejected() throws Exception {
        mvc.perform(putProfile("{\"name\":\"   \"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(userService);
    }

    private MockHttpServletRequestBuilder putProfile(String json) {
        return put("/api/v1/users/me/profile")
                .header("Authorization", customer())
                .contentType(MediaType.APPLICATION_JSON).content(json);
    }

    private String customer() {
        return "Bearer " + jwt.generateToken("c@example.com", "CUSTOMER");
    }

    private static UserProfileResponse profile(String name, String photo) {
        UserProfileResponse profile = new UserProfileResponse();
        profile.setId("u1");
        profile.setName(name);
        profile.setEmail("c@example.com");
        profile.setPhone("01712345678");
        profile.setProfilePhoto(photo);
        profile.setRole("CUSTOMER");
        return profile;
    }
}
