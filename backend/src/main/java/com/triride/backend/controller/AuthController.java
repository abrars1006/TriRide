package com.triride.backend.controller;

import com.triride.backend.model.User;
import com.triride.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User user) {
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body("Email already exists");
        }
        User savedUser = userRepository.save(user);
        return ResponseEntity.ok(savedUser);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User loginReq) {
        Optional<User> userOptional = userRepository.findByEmail(loginReq.getEmail());
        if (userOptional.isPresent() && userOptional.get().getPassword().equals(loginReq.getPassword())) {
            return ResponseEntity.ok(userOptional.get());
        }
        return ResponseEntity.status(401).body("Invalid credentials");
    }
}
