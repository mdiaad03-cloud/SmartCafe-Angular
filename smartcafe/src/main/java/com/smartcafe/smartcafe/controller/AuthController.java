package com.smartcafe.smartcafe.controller;

import com.smartcafe.smartcafe.model.AppUsers;
import com.smartcafe.smartcafe.repository.AppUsersRepository;
import com.smartcafe.smartcafe.service.JwtService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@AllArgsConstructor
@RequestMapping("/api/auth")
public class AuthController {
    private AppUsersRepository AppUsersrepository;
    private PasswordEncoder Passwordencoder;
    private JwtService Jwtservice;
    public record LoginRequest(String username,String password) {}

    @PostMapping("/login")
    public Map<String,String> login(@RequestBody LoginRequest user){
        AppUsers found=AppUsersrepository.findByUsername(user.username()).orElse(null);
        if(found==null||found.getRole()==null||!Passwordencoder.matches(user.password(),found.getPassword())){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid username or password");
        }
        String token=Jwtservice.generateToken(found);
        return Map.of("token",token,"username",found.getUsername(),"role",found.getRole().name());
    }
}
