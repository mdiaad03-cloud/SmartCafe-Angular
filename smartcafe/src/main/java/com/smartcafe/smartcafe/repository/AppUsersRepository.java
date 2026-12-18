package com.smartcafe.smartcafe.repository;

import com.smartcafe.smartcafe.model.AppUsers;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AppUsersRepository extends JpaRepository<AppUsers,Integer> {

    Optional<AppUsers> findByUsername(String username);
    Optional<AppUsers> findByEmail(String email);
    boolean existsByEmail(String email);
}
