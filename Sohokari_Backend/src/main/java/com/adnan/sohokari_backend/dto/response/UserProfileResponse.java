package com.adnan.sohokari_backend.dto.response;

import com.adnan.sohokari_backend.model.User;
import lombok.Data;

/** What a signed-in user may see about their own account. */
@Data
public class UserProfileResponse {

    private String id;
    private String name;
    private String email;
    private String phone;
    private String profilePhoto;
    private String role;

    public static UserProfileResponse from(User user) {
        UserProfileResponse res = new UserProfileResponse();
        res.setId(user.getId());
        res.setName(user.getName());
        res.setEmail(user.getEmail());
        res.setPhone(user.getPhone());
        res.setProfilePhoto(user.getProfilePhoto());
        res.setRole(user.getRole() == null ? null : user.getRole().name());
        return res;
    }
}
