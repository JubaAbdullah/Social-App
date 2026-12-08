import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function passwordMatchValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const password = control.get('password')?.value;
    const rePassword = control.get('rePassword')?.value;

    return password === rePassword ? null : { passwordMismatch: true };
  };
}

export function dateOfBirthValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {

    const selectedDate = control.value;

    if (!selectedDate) {
      return null;
    }

    const today = new Date();

    // Today's date
    const todayDate = today.toISOString().split('T')[0];

    // Minimum allowed birth date (13 years ago)
    const minDate = new Date(
      today.getFullYear() - 13,
      today.getMonth(),
      today.getDate()
    );

    const minDateString = [
      minDate.getFullYear(),
      String(minDate.getMonth() + 1).padStart(2, '0'),
      String(minDate.getDate()).padStart(2, '0')
    ].join('-');

    // Check future date
    if (selectedDate > todayDate) {
      return { futureDate: true };
    }

    // Check minimum age
    if (selectedDate > minDateString) {
      return { underAge: true };
    }

    return null;
  };
}