package com.adnan.sohokari_backend.service;

import com.adnan.sohokari_backend.exception.BadRequestException;

import com.adnan.sohokari_backend.dto.request.UpdateLocationRequest;
import com.adnan.sohokari_backend.dto.request.UpdateProfileRequest;
import com.adnan.sohokari_backend.dto.response.UserProfileResponse;
import com.adnan.sohokari_backend.model.User;
import com.adnan.sohokari_backend.repository.UserRepository;
import com.adnan.sohokari_backend.util.HtmlSanitizer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public Map<String, Double> updateLocation(String email, UpdateLocationRequest req) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("User not found"));

        user.setLatitude(req.getLatitude());
        user.setLongitude(req.getLongitude());
        user.setLocationUpdatedAt(LocalDateTime.now());
        
        userRepository.save(user);

        Map<String, Double> location = new HashMap<>();
        location.put("latitude", user.getLatitude());
        location.put("longitude", user.getLongitude());
        return location;
    }

    public Map<String, Double> getLocation(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("User not found"));

        Map<String, Double> location = new HashMap<>();
        location.put("latitude", user.getLatitude());
        location.put("longitude", user.getLongitude());
        return location;
    }

    public UserProfileResponse getMe(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("User not found"));

        return UserProfileResponse.from(user);
    }

    public UserProfileResponse updateProfile(String email, UpdateProfileRequest req) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("User not found"));

        if (req.getName() != null) {
            String name = HtmlSanitizer.sanitize(req.getName());
            if (name.isBlank()) {
                throw new BadRequestException("Name must not be blank");
            }
            user.setName(name);
        }
        // The mobile app sends "" when it doesn't know the number; that must not erase it
        if (req.getPhone() != null && !req.getPhone().isBlank()) user.setPhone(req.getPhone());
        if (req.getProfilePhoto() != null) user.setProfilePhoto(req.getProfilePhoto());
        
        user.setUpdatedAt(LocalDateTime.now());
        return UserProfileResponse.from(userRepository.save(user));
    }
}
