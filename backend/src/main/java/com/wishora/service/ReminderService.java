package com.wishora.service;

import com.wishora.dto.WishoraDtos.CreateSavedDateRequest;
import com.wishora.dto.WishoraDtos.SavedDateDto;
import com.wishora.entity.SavedCelebrationDate;
import com.wishora.entity.User;
import com.wishora.exception.BadRequestException;
import com.wishora.exception.ResourceNotFoundException;
import com.wishora.exception.UnauthorizedException;
import com.wishora.repository.SavedCelebrationDateRepository;
import com.wishora.repository.UserRepository;
import com.wishora.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;

@Service
public class ReminderService {

    private final SavedCelebrationDateRepository dateRepository;
    private final UserRepository userRepository;

    public ReminderService(SavedCelebrationDateRepository dateRepository, UserRepository userRepository) {
        this.dateRepository = dateRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<SavedDateDto> listMine(AuthenticatedUser principal) {
        return dateRepository.findByUserIdOrderByCelebrationDateAsc(principal.userId()).stream()
                .map(this::toDto)
                .sorted(Comparator.comparingLong(SavedDateDto::daysUntil))
                .toList();
    }

    @Transactional
    public SavedDateDto create(CreateSavedDateRequest req, AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        LocalDate parsedDate;
        try {
            parsedDate = LocalDate.parse(req.celebrationDate().trim());
        } catch (Exception ex) {
            throw new BadRequestException("Invalid date format; expected YYYY-MM-DD.");
        }

        SavedCelebrationDate d = new SavedCelebrationDate();
        d.setUser(user);
        d.setPersonName(req.personName().trim());
        d.setRelationship(req.relationship() != null ? req.relationship().trim() : null);
        d.setOccasionName(req.occasionName().trim());
        d.setCelebrationDate(parsedDate);
        d.setRemindDaysBefore(req.remindDaysBefore() != null && req.remindDaysBefore() >= 0 ? req.remindDaysBefore() : 3);
        d.setNotes(req.notes() != null ? req.notes().trim() : null);
        return toDto(dateRepository.save(d));
    }

    @Transactional
    public void delete(Long id, AuthenticatedUser principal) {
        SavedCelebrationDate d = dateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found: " + id));
        if (!d.getUser().getId().equals(principal.userId()) && !"ADMIN".equals(principal.role())) {
            throw new UnauthorizedException("Not allowed to delete this reminder.");
        }
        dateRepository.delete(d);
    }

    private SavedDateDto toDto(SavedCelebrationDate d) {
        LocalDate today = LocalDate.now();
        LocalDate nextOccurrence = d.getCelebrationDate().withYear(today.getYear());
        if (nextOccurrence.isBefore(today)) {
            nextOccurrence = nextOccurrence.plusYears(1);
        }
        long daysUntil = ChronoUnit.DAYS.between(today, nextOccurrence);
        int threshold = d.getRemindDaysBefore() != null ? d.getRemindDaysBefore() : 3;
        return new SavedDateDto(
                d.getId(),
                d.getPersonName(),
                d.getRelationship(),
                d.getOccasionName(),
                d.getCelebrationDate().toString(),
                threshold,
                d.getNotes(),
                daysUntil,
                daysUntil <= threshold
        );
    }
}
