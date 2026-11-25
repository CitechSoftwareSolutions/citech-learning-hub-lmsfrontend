import { QuestionFormData, ValidationError } from './types';

export function validateQuestionForm(formData: QuestionFormData): ValidationError {
  const errors: ValidationError = {};

  // Title
  if (!formData.title.trim()) {
    errors.title = 'Question title / summary is required.';
  } else if (formData.title.trim().length < 5) {
    errors.title = 'Question title should be at least 5 characters.';
  }

  // Question stem
  if (!formData.questionStem.trim()) {
    errors.questionStem = 'Question stem is required.';
  } else if (formData.questionStem.trim().length < 15) {
    errors.questionStem = 'Question stem should provide sufficient detail (at least 15 characters).';
  }

  // Category
  if (!formData.categoryId) {
    errors.categoryId = 'Please select a curriculum category.';
  }

  // Type Specific Validations
  if (formData.type === 'single_choice' || formData.type === 'mcq' || formData.type === 'true_false') {
    if (!formData.options || formData.options.length < 2) {
      errors.options = 'At least 2 options are required.';
    } else {
      let emptyOptions = false;
      let hasCorrect = false;

      formData.options.forEach((opt, idx) => {
        if (!opt.text.trim()) {
          emptyOptions = true;
          errors[`option_${idx}`] = `Option ${opt.label} text cannot be empty.`;
        }
        if (opt.isCorrect) {
          hasCorrect = true;
        }
      });

      if (emptyOptions) {
        errors.options = 'All option text fields must be filled.';
      }
      if (!hasCorrect) {
        errors.correctOption = 'Please select at least one correct option.';
      }
    }
  }

  if (formData.type === 'matching') {
    if (!formData.matchingTheme || !formData.matchingTheme.trim()) {
      errors.matchingTheme = 'Matching Theme / Lead-in statement is required.';
    }

    if (!formData.options || formData.options.length < 3) {
      errors.options = 'Matching requires at least 3 candidate options.';
    }

    if (!formData.matchingScenarios || formData.matchingScenarios.length === 0) {
      errors.matchingScenarios = 'At least 1 scenario stem is required for Matching.';
    } else {
      formData.matchingScenarios.forEach((scenario, idx) => {
        if (!scenario.scenarioText.trim()) {
          errors[`scenario_${idx}`] = `Scenario #${idx + 1} text cannot be empty.`;
        }
        if (!scenario.correctOptionId) {
          errors[`scenario_opt_${idx}`] = `Scenario #${idx + 1} must have a matching correct option assigned.`;
        }
      });
    }
  }

  if (formData.type === 'short_answer') {
    const validAnswers = (formData.acceptedShortAnswers || []).filter((ans) => ans.trim().length > 0);
    if (validAnswers.length === 0) {
      errors.acceptedShortAnswers = 'At least one accepted short answer response is required.';
    }
  }

  // Explanation
  if (!formData.explanation || !formData.explanation.trim()) {
    errors.explanation = 'Detailed explanation / rationale is required for learning feedback.';
  } else if (formData.explanation.trim().length < 10) {
    errors.explanation = 'Explanation should be at least 10 characters long.';
  }

  return errors;
}
