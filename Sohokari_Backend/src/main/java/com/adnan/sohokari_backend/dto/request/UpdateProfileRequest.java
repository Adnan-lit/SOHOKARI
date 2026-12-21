package com.adnan.sohokari_backend.dto.request;

import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    /** Optional: leave out to keep the current name. */
    @Pattern(regexp = "(?s).*\\S.*", message = "Name must not be blank")
    private String name;

    private String phone;

    private String profilePhoto;
}
