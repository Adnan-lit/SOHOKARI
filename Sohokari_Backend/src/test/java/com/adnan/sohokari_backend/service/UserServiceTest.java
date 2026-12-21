package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.dto.request.UpdateProfileRequest;
import com.adnan.sohokari_backend.dto.response.UserProfileResponse;
import com.adnan.sohokari_backend.exception.BadRequestException;
import com.adnan.sohokari_backend.model.Role;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock UserRepository users;
    @InjectMocks UserService service;

    @BeforeEach
    void existingUser() {
        User user = new User();
        user.setId("u1");
        user.setName("Rahim");
        user.setEmail("c@example.com");
        user.setPhone("01712345678");
        user.setRole(Role.CUSTOMER);
        when(users.findByEmail("c@example.com")).thenReturn(Optional.of(user));
    }

    @Test
    void photoOnlyUpdateKeepsName() {
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setProfilePhoto("/uploads/a.jpg");

        UserProfileResponse profile = service.updateProfile("c@example.com", req);

        assertThat(profile.getName()).isEqualTo("Rahim");
        assertThat(profile.getProfilePhoto()).isEqualTo("/uploads/a.jpg");
    }

    @Test
    void nameIsTrimmed() {
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        UserProfileResponse profile = service.updateProfile("c@example.com", rename("  Karim  "));

        assertThat(profile.getName()).isEqualTo("Karim");
    }

    @Test
    void nameMadeOnlyOfTagsIsRejected() {
        assertThatThrownBy(() -> service.updateProfile("c@example.com", rename("<b></b>")))
                .isInstanceOf(BadRequestException.class);

        verify(users, never()).save(any());
    }

    /** The mobile app sends "" when it doesn't know the number, and saving must not erase it. */
    @Test
    void blankPhoneKeepsTheNumber() {
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        UpdateProfileRequest req = rename("Karim");
        req.setPhone("");

        assertThat(service.updateProfile("c@example.com", req).getPhone()).isEqualTo("01712345678");
    }

    @Test
    void newPhoneIsSaved() {
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setPhone("01898765432");

        assertThat(service.updateProfile("c@example.com", req).getPhone()).isEqualTo("01898765432");
    }

    @Test
    void getMeReturnsTheUser() {
        UserProfileResponse me = service.getMe("c@example.com");

        assertThat(me.getId()).isEqualTo("u1");
        assertThat(me.getName()).isEqualTo("Rahim");
        assertThat(me.getEmail()).isEqualTo("c@example.com");
        assertThat(me.getPhone()).isEqualTo("01712345678");
        assertThat(me.getRole()).isEqualTo("CUSTOMER");
    }

    private static UpdateProfileRequest rename(String name) {
        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setName(name);
        return req;
    }
}
