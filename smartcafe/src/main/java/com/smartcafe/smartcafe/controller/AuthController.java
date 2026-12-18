package com.smartcafe.smartcafe.controller;

import com.smartcafe.smartcafe.model.AppUsers;
import com.smartcafe.smartcafe.repository.AppUsersRepository;
import com.smartcafe.smartcafe.service.JwtService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
    public record LoginRequest(String username,String email,String password) {}

    @PostMapping("/login")
    public Map<String,String> login(@RequestBody LoginRequest user){
        AppUsers found=null;
        if(user.username()!=null && !user.username().isBlank()){
            found=AppUsersrepository.findByUsername(user.username().trim()).orElse(null);
        }else if(user.email()!=null){
            found=AppUsersrepository.findByEmail(user.email().trim()).orElse(null);
        }
        if(found==null||found.getRole()==null||user.password()==null||!Passwordencoder.matches(user.password(),found.getPassword())){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid username or password");
        }
        String token=Jwtservice.generateToken(found);
        String name=found.getName()!=null?found.getName():"";
        String username=found.getUsername()!=null?found.getUsername():"";
        return Map.of("token",token,"username",username,"email",found.getEmail(),"name",name,"role",found.getRole().name());
    }
    @GetMapping("/me")
    public Map<String,String> me(){
        Authentication auth=SecurityContextHolder.getContext().getAuthentication();
        String role=auth.getAuthorities().iterator().next().getAuthority().replace("ROLE_","");
        return Map.of("email",auth.getName(),"role",role);
    }

}
