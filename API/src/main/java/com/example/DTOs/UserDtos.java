package com.example.DTOs;

import com.example.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserDtos {
    public record RegisterUserRequest(
            @NotBlank String username,
            @NotBlank @Size(min = 6) String password,
            @NotBlank String firstName,
            @NotBlank String lastName,
            @NotBlank @Email String email
            ) {}

    public record LoginRequest(
            @NotBlank String username,
            @NotBlank String password
    ) {}

    public record UserResponse(
            Long id,
            String username,
            String firstName,
            String lastName,
            String email
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(user.getId(),
                    user.getUsername(),
                    user.getFirstName(),
                    user.getLastName(),
                    user.getEmail());
        }
    }

    public record AuthResponse(
            String token,
            UserResponse user
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Prenumele este obligatoriu")
            String firstName,

            @NotBlank(message = "Numele este obligatoriu")
            String lastName,

            @NotBlank(message = "Email-ul este obligatoriu")
            @Email(message = "Format email invalid")
            String email
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Parola curentă este obligatorie")
            String currentPassword,

            @NotBlank(message = "Parola nouă este obligatorie")
            @Size(min = 6, message = "Parola nouă trebuie să aibă minim 6 caractere")
            String newPassword
    ) {}
}
