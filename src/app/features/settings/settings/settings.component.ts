
import { Component, inject, signal } from '@angular/core';

import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { finalize } from 'rxjs';

import { ChangePasswordService } from '../../../core/services/changePassword/change-password.service';

// Custom Validator
function passwordMatchValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const newPassword = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (!newPassword || !confirmPassword) {
    return null;
  }

  return newPassword === confirmPassword
    ? null
    : { passwordMismatch: true };
}

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
})
export class SettingsComponent {
  private readonly changePasswordService = inject(ChangePasswordService);
  private readonly fb = inject(FormBuilder);

  // Show / Hide Password
  showCurrentPassword = signal(false);
  showNewPassword = signal(false);
  showConfirmPassword = signal(false);

  // Loading
  isSubmitting = signal(false);

  // Change Password Form
  changePasswordForm = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required]],

      newPassword: [
        '',
        [Validators.required, Validators.minLength(8)],
      ],

      confirmPassword: ['', [Validators.required]],
    },
    {
      validators: passwordMatchValidator,
    },
  );

  // Check if input is invalid
  isControlInvalid(controlName: string): boolean {
    const control = this.changePasswordForm.get(controlName);

    return !!control && control.invalid && (control.touched || control.dirty);
  }

  // Check if input is valid
  isControlValid(controlName: string): boolean {
    const control = this.changePasswordForm.get(controlName);

    return !!control && control.valid && (control.touched || control.dirty);
  }

  // Confirm Password Invalid
  isConfirmPasswordInvalid(): boolean {
    const control = this.changePasswordForm.get('confirmPassword');

    return (
      !!control &&
      (control.touched || control.dirty) &&
      (control.hasError('required') ||
        this.changePasswordForm.hasError('passwordMismatch'))
    );
  }

  // Confirm Password Valid
  isConfirmPasswordValid(): boolean {
    const control = this.changePasswordForm.get('confirmPassword');

    return (
      !!control &&
      control.valid &&
      !this.changePasswordForm.hasError('passwordMismatch') &&
      (control.touched || control.dirty)
    );
  }

  // Submit Form
  submitChangePassword(): void {
    if (this.changePasswordForm.invalid) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    if (this.isSubmitting()) return;

    const { password, newPassword } =
      this.changePasswordForm.getRawValue();

    this.changePassword({
      password,
      newPassword,
    });
  }

  // Change Password API
  changePassword(body: {
    password: string;
    newPassword: string;
  }): void {
    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);

    this.changePasswordService
      .changePassword(body)
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
        }),
      )
      .subscribe({
        next: (res) => {
          console.log(res);

          this.changePasswordForm.reset();

          this.showCurrentPassword.set(false);
          this.showNewPassword.set(false);
          this.showConfirmPassword.set(false);
        },

        error: (err) => {
          console.error(err);
        },
      });
  }
}
