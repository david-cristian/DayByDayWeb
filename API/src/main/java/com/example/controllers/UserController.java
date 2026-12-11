package com.example.controllers;
import java.util.List;
import java.util.UUID;

import com.example.DTOs.UserDtos;
import com.example.User;
import com.example.UserService;
import com.example.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserDtos.AuthResponse> register(@Valid @RequestBody UserDtos.RegisterUserRequest request) {
        User user = new User(
                request.username(),
                request.password(),
                request.firstName(),
                request.lastName(),
                request.email()
        );
        User saved = userService.registerUser(user);
        UserDtos.UserResponse userResponse = UserDtos.UserResponse.from(saved);
        String token = jwtService.generateToken(saved.getId(), saved.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(new UserDtos.AuthResponse(token, userResponse));
    }

    @PostMapping("/login")
    public ResponseEntity<UserDtos.AuthResponse> login(@Valid @RequestBody UserDtos.LoginRequest request) {
        User user = userService.login(request.username(), request.password());
        UserDtos.UserResponse userResponse = UserDtos.UserResponse.from(user);
        String token = jwtService.generateToken(user.getId(), user.getUsername());
        return ResponseEntity.ok(new UserDtos.AuthResponse(token, userResponse));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserDtos.UserResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(UserDtos.UserResponse.from(userService.getUserById(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDtos.UserResponse> update(@PathVariable Long id, @Valid @RequestBody UserDtos.UpdateProfileRequest request) {
        User updatedDetails = new User();
        updatedDetails.setFirstName(request.firstName());
        updatedDetails.setLastName(request.lastName());
        updatedDetails.setEmail(request.email());

        User updated = userService.updateUser(id, updatedDetails);
        return ResponseEntity.ok(UserDtos.UserResponse.from(updated));
    }

    @GetMapping
    public ResponseEntity<List<UserDtos.UserResponse>> getAll() {
        List<UserDtos.UserResponse> users = userService.getAllUsers().stream()
                .map(UserDtos.UserResponse::from)
                .toList();
        return ResponseEntity.ok(users);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteById(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/password")
    public ResponseEntity<Void> changePassword(
            @PathVariable Long id,
            @Valid @RequestBody UserDtos.ChangePasswordRequest request) {
        userService.changePassword(id, request.currentPassword(), request.newPassword());
        return ResponseEntity.noContent().build();
    }
}
