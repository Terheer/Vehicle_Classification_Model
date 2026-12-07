# AGENTS.md — VisionClass AI

## 1. Project Overview

Build a professional, modern AI-powered vehicle image classification web application called **VisionClass AI**.

The application uses an existing trained PyTorch CNN model to classify uploaded images into three categories:

- Bus
- Truck
- Motorcycle

The trained model is stored in:

`model/cnn_model.pth`

This is an inference application, not a model-training application.

The primary objective is to create a fully functional, reliable, responsive, and visually appealing application that demonstrates the capabilities of the existing CNN.

## 2. Core Development Principles

Follow these rules throughout development:

- Prioritize working functionality over unnecessary complexity.
- Write clean, readable, modular, and maintainable code.
- Use clear and descriptive variable, function, and file names.
- Avoid duplicated code.
- Follow established Python and JavaScript best practices.
- Do not introduce unnecessary dependencies.
- Never implement fake functionality or placeholder predictions.
- Do not claim a feature works unless it has been implemented and tested.
- Explain important technical decisions briefly.
- Do not silently make assumptions about the trained model.
- Ask for clarification when essential information is unavailable.
- Inspect existing files before creating or modifying project files.
- Preserve working functionality when making changes.
- Do not delete or overwrite existing project files without a valid reason.

## 3. Technology Stack

### Backend
- Python 3.11 or compatible version.
- FastAPI.
- PyTorch.
- Pillow for image processing.
- Uvicorn for the development server.
- Pydantic for request and response validation.

### Frontend
- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- Lucide React for icons.

Use a clean separation between frontend and backend.

## 4. CNN Model Requirements

This section is critical.

The existing trained model must be preserved.

- Use the existing `model/cnn_model.pth`.
- Never retrain, overwrite, or modify the trained weights.
- Do not replace the model with a pretrained model or a different architecture.
- Inspect the checkpoint before attempting to load it.
- Determine the original CNN architecture from available evidence.
- Reconstruct the exact architecture required by the saved state dictionary.
- Match all layer names, dimensions, channels, and parameter shapes.
- Preserve the original output class ordering.
- Never guess the architecture or class mapping.
- Load the model once during backend startup rather than on every prediction request.
- Use CPU-compatible inference by default, with optional GPU support when available.
- Set the model to evaluation mode using `model.eval()`.
- Use `torch.inference_mode()` during predictions.
- Load the checkpoint safely using PyTorch's appropriate loading options.
- Do not use unrestricted deserialization of untrusted checkpoint files.

If the architecture or preprocessing cannot be established, request the missing information rather than inventing it.

## 5. Image Preprocessing

Image preprocessing must match the original training pipeline.

Before implementing preprocessing, establish:

- Original input image dimensions.
- Image color format.
- Resize method.
- Normalization mean and standard deviation.
- Any additional transformations applied during training.

Additional requirements:

- Convert uploaded images to RGB when appropriate.
- Handle different image formats safely.
- Maintain the correct tensor dimensions.
- Apply the same normalization used during training.
- Do not introduce random data augmentation during inference.
- Handle malformed or unsupported images gracefully.
- Ensure preprocessing produces the exact tensor format expected by the CNN.

Never assume ImageNet normalization or a particular input size without evidence.

## 6. Classification Requirements

The application must classify uploaded vehicle images into exactly three categories:

1. Bus
2. Truck
3. Motorcycle

The application must:

1. Accept an uploaded image.
2. Validate the image.
3. Display an image preview.
4. Send the image to the backend.
5. Preprocess the image correctly.
6. Run inference using the trained CNN.
7. Obtain the predicted class.
8. Calculate class confidence scores using softmax when appropriate.
9. Return the prediction and confidence scores.
10. Display the result clearly.

Additional requirements:

- Class labels must remain consistent with the original training configuration.
- Verify the relationship between output indices and class labels.
- Do not assume that the order of classes listed in this document matches the model's output indices.
- Return confidence scores for all three categories.
- Display confidence as a percentage.
- Do not present confidence scores as guaranteed probabilities of correctness.
- Never fabricate predictions.

## 7. Backend Architecture

Organize the backend into modular files.

Suggested structure:

backend/
- app/
  - main.py
  - model.py
  - inference.py
  - preprocessing.py
  - schemas.py
  - config.py
- tests/
- requirements.txt

Backend requirements:

- Use FastAPI endpoints.
- Implement a health-check endpoint.
- Implement an image-prediction endpoint.
- Validate file uploads.
- Handle model-loading failures.
- Handle invalid image uploads.
- Return structured JSON responses.
- Include appropriate HTTP status codes.
- Configure CORS for the local frontend.
- Avoid loading the model repeatedly.
- Keep inference logic separate from API routing.
- Use appropriate request and response schemas.
- Include meaningful error messages.
- Avoid blocking the event loop with long-running inference operations.

Suggested endpoints:

`GET /api/health`

`POST /api/predict`

Example prediction response structure:

{
  "predicted_class": "Bus",
  "confidence": 0.95,
  "probabilities": {
    "Bus": 0.95,
    "Truck": 0.03,
    "Motorcycle": 0.02
  }
}

The values above are illustrative only. Always return actual model predictions.

## 8. Frontend Requirements

Create a polished, professional, responsive interface.

The design should feel like a modern AI product rather than a basic machine-learning demonstration.

### Main interface

Include:

- Application logo and name.
- Clear navigation.
- Hero section introducing the application.
- Image upload area.
- Drag-and-drop support.
- Browse-files button.
- Image preview.
- Classify Image button.
- Loading state.
- Prediction results.
- Confidence score.
- Confidence breakdown for all three classes.
- Classification history for the current session.
- Reset or classify-another-image functionality.

### Prediction results

Display:

- Uploaded image.
- Predicted vehicle category.
- Confidence percentage.
- Confidence breakdown for Bus, Truck, and Motorcycle.
- A clear visual indicator of the predicted category.

Never fabricate prediction results.

### UI/UX guidelines

- Use a consistent design system.
- Maintain good typography and spacing.
- Use accessible color contrast.
- Include subtle animations where appropriate.
- Provide clear error and success feedback.
- Make the interface mobile-responsive.
- Avoid excessive gradients, shadows, and unnecessary decorative elements.
- Ensure buttons and interactive elements have clear hover, focus, and disabled states.
- Use meaningful empty states.
- Make the upload process intuitive.
- Provide clear feedback when an image is being processed.

## 9. Visual Design Direction

Use a modern, minimal, technology-focused aesthetic.

Suggested direction:

- Deep navy or charcoal as the primary dark color.
- White or light neutral backgrounds.
- Blue or violet as an accent color.
- Clean typography.
- Rounded but restrained interface elements.
- Professional dashboard-style layouts.
- High-quality spacing and visual hierarchy.
- Vehicle-related imagery used thoughtfully.

Avoid:

- Generic AI website templates.
- Excessive glassmorphism.
- Overloaded dashboards.
- Unnecessary charts.
- Excessive animations.
- Random decorative icons.
- Cluttered layouts.

The application should look polished enough to demonstrate in a professional AI/ML portfolio.

## 10. Security and Reliability

- Validate uploaded file types.
- Limit maximum upload size.
- Do not trust file extensions alone.
- Handle corrupted images.
- Avoid exposing internal server errors to users.
- Never expose local file paths or sensitive configuration.
- Do not execute uploaded files.
- Keep model files outside publicly accessible frontend directories.
- Use environment variables for configurable settings.
- Keep dependencies reasonably up to date.
- Add appropriate logging.
- Avoid storing uploaded images permanently unless explicitly required.
- Ensure temporary files are cleaned up appropriately.

## 11. Testing Requirements

Test the application before declaring it complete.

### Backend tests

- Model loads successfully.
- Health endpoint works.
- Valid image uploads are accepted.
- Invalid files are rejected.
- Predictions return valid class labels.
- Confidence scores are correctly formatted.
- Missing model files are handled appropriately.
- The output contains exactly three class probabilities.
- Probabilities are valid and sum approximately to 1 when softmax is used.
- Inference works on CPU.

### Frontend tests

- Image upload works.
- Image preview works.
- Classification button works.
- Loading states display correctly.
- Prediction results display correctly.
- Error messages are understandable.
- Responsive layout works.
- Users can classify multiple images in succession.

Test with multiple images from all three categories.

Do not claim that classification accuracy is 100% or that the model has been validated on new data without evidence.

## 12. Development Workflow

Work incrementally.

Follow this sequence:

### Phase 1: Project and Model Inspection
- Inspect the existing project structure.
- Inspect the CNN checkpoint.
- Identify layer names, tensor shapes, and parameter count.
- Establish what additional information is needed.

### Phase 2: CNN Reconstruction
- Reconstruct the original CNN architecture.
- Establish the correct class mapping.
- Establish the original image preprocessing pipeline.
- Load the existing checkpoint.
- Verify that all model weights load successfully.

### Phase 3: Inference Testing
- Implement standalone image inference.
- Test with sample images.
- Verify that the model returns valid predictions.
- Confirm that all three categories are handled correctly.

### Phase 4: FastAPI Backend
- Implement model loading.
- Implement image preprocessing.
- Implement prediction endpoints.
- Implement input validation and error handling.
- Test the API independently.

### Phase 5: React Frontend
- Create the application layout.
- Implement the upload interface.
- Implement image previews.
- Implement loading and error states.
- Implement prediction result components.

### Phase 6: Frontend and Backend Integration
- Connect React to FastAPI.
- Test image uploads.
- Display real predictions.
- Handle API errors gracefully.

### Phase 7: Final Testing and Refinement
- Test the complete application.
- Test all three vehicle categories.
- Fix bugs.
- Improve responsiveness.
- Refine the visual design.

### Phase 8: Documentation
- Create complete setup instructions.
- Document API endpoints.
- Document model requirements.
- Explain how to run the application locally.

Do not skip phases or build the frontend around unverified predictions.

Before moving to another phase, ensure the previous phase is working.

## 13. Documentation

Create a README.md containing:

- Project overview.
- Application features.
- Technology stack.
- Project structure.
- Installation instructions.
- Backend setup.
- Frontend setup.
- How to run the application.
- Model requirements.
- API endpoint documentation.
- Known limitations.
- Example screenshots where available.

Include clear commands for Linux development environments.

## 14. Code Quality Standards

### Python
- Follow PEP 8 conventions.
- Use type hints.
- Use meaningful function and class names.
- Keep functions focused and reusable.
- Handle exceptions explicitly.
- Avoid unnecessary global variables.
- Separate configuration from application logic.

### TypeScript and React
- Use functional components and React hooks.
- Use TypeScript types and interfaces.
- Keep components small and reusable.
- Separate API communication from UI components.
- Avoid unnecessary state duplication.
- Use accessible HTML elements.
- Maintain consistent formatting.

## 15. Final Expectations

The finished application must:

- Use the actual trained CNN.
- Correctly classify images into Bus, Truck, and Motorcycle.
- Have a functional FastAPI backend.
- Have a polished React frontend.
- Work locally without unnecessary external services.
- Be responsive and accessible.
- Have clean and maintainable source code.
- Include setup documentation.
- Be ready for a professional project demonstration.

### Most Important Rules

1. Preserve the integrity of the original trained CNN.
2. Never guess the CNN architecture, preprocessing pipeline, or class-label ordering.
3. Never fabricate predictions or confidence scores.
4. Verify real inference before developing the frontend around it.
5. Build incrementally and test each development phase.
6. Prioritize prediction correctness, reliability, and usability over unnecessary visual complexity.
7. Keep your responsesconcise and to the point, unless asked otherwise