# AGENTS.md — VisionClass AI

## 1. Project Overview

Build a professional, modern AI-powered vehicle image classification web application called **VisionClass AI**.

The application uses an existing trained PyTorch Convolutional Neural Network (CNN) to classify uploaded vehicle images into three categories:

- Bus
- Truck
- Motorcycle
- Car

The project includes two important existing files:

1. `/home/terheer/Desktop/cnn-web-app/my_cnn.pth` — the trained CNN state dictionary.
2. `/home/terheer/Desktop/cnn-web-app/cnnresnet (1).ipynb` — the original Jupyter Notebook containing the model implementation and training workflow.

The application must use the existing trained model for inference. Do not train a new model or replace the existing CNN.

The primary objective is to create a fully functional, reliable, responsive, and visually appealing web application suitable for professional demonstration and an AI/ML portfolio.

## 2. Core Development Principles

Follow these rules throughout development:

- Prioritize working functionality over unnecessary complexity.
- Write clean, readable, modular, and maintainable code.
- Use clear and descriptive variable, function, and file names.
- Follow established Python and JavaScript best practices.
- Avoid duplicated code.
- Do not introduce unnecessary dependencies.
- Never implement fake functionality or placeholder predictions.
- Never claim a feature works unless it has been implemented and tested.
- Explain important technical decisions briefly.
- Inspect existing files before creating or modifying project files.
- Preserve working functionality when making changes.
- Do not delete or overwrite existing project files without a valid reason.
- Do not silently make assumptions about the model.
- Ask for clarification when essential information is unavailable.
- Follow the development phases outlined in this document.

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

### Development
- Git for version control.
- Jupyter Notebook for inspecting the original model implementation.
- OpenCode as the AI-assisted development environment.

Use a clean separation between frontend, backend, model files, and notebooks.

## 4. Existing Model and Notebook Requirements

This section is critical.

Before writing application code, inspect both existing files:

- `model/cnn_model.pth`
- `notebooks/training_notebook.ipynb`

The original Jupyter Notebook is the primary reference for understanding how the CNN was built and trained.

The saved `.pth` checkpoint is the primary reference for verifying and loading the learned weights.

### Notebook inspection

Carefully inspect the notebook to identify:

- CNN architecture and model class definition.
- Convolutional layers.
- Pooling layers.
- Activation functions.
- Fully connected layers.
- Dropout layers, if any.
- Forward propagation implementation.
- Number of output classes.
- Dataset loading and organization.
- Original class-label mapping.
- Image dimensions.
- Image transformations.
- Normalization values.
- Training and validation procedures.
- Model-saving implementation.
- Any inference or evaluation code.

Do not assume that every notebook cell was executed or that every code cell represents the final trained model.

Identify which architecture and preprocessing configuration correspond to the saved checkpoint.

### Checkpoint inspection

Inspect the `.pth` checkpoint and identify:

- State dictionary keys.
- Tensor dimensions.
- Layer parameter shapes.
- Total number of parameters.
- Compatibility with the architecture defined in the notebook.

Compare the notebook architecture with the saved checkpoint to ensure that the reconstructed model can load all trained weights correctly.

### Model preservation

- Never retrain the existing model.
- Never overwrite or modify the original checkpoint.
- Never replace the CNN with a pretrained architecture.
- Never invent missing architecture details.
- Never assume class ordering.
- Preserve the original model's forward-pass implementation.
- Use the exact architecture corresponding to the trained checkpoint.
- Use `model.eval()` for inference.
- Use `torch.inference_mode()` during predictions.
- Load the model once during backend startup.
- Support CPU inference by default, with optional GPU support when available.

If there are inconsistencies between the notebook and checkpoint, investigate them and report the issue before proceeding.

## 5. Image Preprocessing Requirements

The original notebook must be used to establish the correct preprocessing pipeline.

Identify:

- Original input image dimensions.
- Image color format.
- Resize method.
- Normalization mean and standard deviation.
- Tensor conversion method.
- Additional image transformations.
- Any preprocessing applied before feeding images into the CNN.

The inference pipeline must reproduce the original training preprocessing.

Additional requirements:

- Convert uploaded images to RGB when appropriate.
- Handle supported image formats safely.
- Maintain the correct tensor dimensions.
- Apply the original normalization.
- Do not introduce random data augmentation during inference.
- Handle corrupted and unsupported images gracefully.
- Ensure that the final tensor format matches the CNN's expected input.

Never assume ImageNet normalization or a particular image size without checking the notebook.

## 6. Classification Requirements

The application must classify uploaded vehicle images into exactly three categories:

1. Bus
2. Truck
3. Motorcycle

The application must:

1. Accept an uploaded image.
2. Validate the uploaded image.
3. Display an image preview.
4. Send the image to the backend.
5. Apply the original preprocessing pipeline.
6. Run inference using the existing trained CNN.
7. Obtain the predicted class.
8. Calculate class confidence scores using softmax when appropriate.
9. Return the predicted category and confidence scores.
10. Display the results clearly.

### Class mapping

The exact output order must be recovered from the original notebook.

Do not assume that the order listed in this document matches the CNN's output indices.

Preserve the original class-to-index mapping.

Never change the class mapping simply to make it match the order of the categories in the interface.

### Confidence scores

- Display confidence as a percentage.
- Provide a breakdown for all three categories.
- Ensure confidence values come from actual model inference.
- Do not present confidence as a guarantee of prediction correctness.
- Do not fabricate predictions or confidence scores.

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

### Backend requirements

- Use FastAPI.
- Implement a health-check endpoint.
- Implement an image-prediction endpoint.
- Validate uploaded files.
- Handle model-loading failures.
- Handle invalid image uploads.
- Return structured JSON responses.
- Include appropriate HTTP status codes.
- Configure CORS for the local frontend.
- Load the model only once.
- Keep inference logic separate from API routing.
- Use appropriate request and response schemas.
- Include meaningful error messages.
- Avoid blocking the event loop with long-running inference operations.

### Suggested API endpoints

GET `/api/health`

POST `/api/predict`

### Example prediction response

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

The application should feel like a modern AI product rather than a basic machine-learning demonstration.

### Main interface

Include:

- Application logo and name.
- Clear navigation.
- Hero section introducing VisionClass AI.
- Image upload area.
- Drag-and-drop support.
- Browse-files button.
- Image preview.
- Classify Image button.
- Loading state.
- Prediction results.
- Confidence score.
- Confidence breakdown for all three categories.
- Classification history for the current session.
- Reset or classify-another-image functionality.

### Prediction results

Display:

- Uploaded image.
- Predicted vehicle category.
- Confidence percentage.
- Confidence breakdown for Bus, Truck, and Motorcycle.
- A clear visual indicator of the predicted category.

### User experience

- Provide clear upload instructions.
- Display image previews before classification.
- Show a loading indicator while the model is processing.
- Disable inappropriate interactions during processing.
- Display understandable error messages.
- Allow users to classify another image easily.
- Provide meaningful empty states.
- Never display fabricated results.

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
- Thoughtful use of vehicle-related imagery.
- Subtle transitions and animations.

Avoid:

- Generic AI website templates.
- Excessive glassmorphism.
- Overloaded dashboards.
- Unnecessary charts.
- Excessive animations.
- Random decorative icons.
- Cluttered layouts.
- Unnecessary visual elements that distract from the classification experience.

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
- Clean up temporary files appropriately.

## 11. Testing Requirements

Test the application before declaring it complete.

### Model tests

- Model architecture matches the notebook.
- Checkpoint loads successfully.
- All expected weights load without unexpected missing or mismatched keys.
- Model enters evaluation mode.
- Input dimensions match the original training configuration.
- Preprocessing matches the original notebook.
- Class mapping is correct.
- Inference works on CPU.
- Predictions return valid output dimensions.

### Backend tests

- Health endpoint works.
- Valid image uploads are accepted.
- Invalid files are rejected.
- Predictions return valid class labels.
- Confidence scores are correctly formatted.
- Missing model files are handled appropriately.
- The output contains exactly three class probabilities.
- Probabilities sum approximately to 1 when softmax is used.
- Multiple prediction requests work correctly.

### Frontend tests

- Image upload works.
- Image preview works.
- Classification button works.
- Loading states display correctly.
- Prediction results display correctly.
- Error messages are understandable.
- Responsive layout works.
- Users can classify multiple images in succession.

Test using multiple sample images from all three categories.

Do not claim that the model has achieved 100% accuracy or has been validated on new data without evidence.

## 12. Development Workflow

Work incrementally and follow these phases.

### Phase 1: Project and Model Inspection

- Inspect the existing project structure.
- Locate the `.pth` checkpoint and original notebook.
- Inspect the notebook's model implementation.
- Identify the original architecture.
- Inspect checkpoint layer names and tensor dimensions.
- Establish preprocessing requirements.
- Establish the exact class-label mapping.
- Identify missing information or inconsistencies.

Produce a technical inspection report before implementation.

### Phase 2: CNN Reconstruction

- Recreate the exact CNN architecture from the notebook.
- Preserve the original forward-pass implementation.
- Establish the original class mapping.
- Implement the original image preprocessing pipeline.
- Load the existing checkpoint.
- Verify that all expected model weights load successfully.

Do not modify the original checkpoint.

### Phase 3: Independent Inference Testing

- Create a standalone inference script.
- Load the reconstructed CNN.
- Test images using the original preprocessing pipeline.
- Verify prediction output dimensions.
- Confirm that predictions map to the correct categories.
- Test multiple images.
- Document any limitations.

Do not proceed until the model can perform real inference successfully.

### Phase 4: FastAPI Backend

- Implement model loading.
- Implement image preprocessing.
- Implement prediction endpoints.
- Implement input validation.
- Implement structured responses.
- Implement error handling.
- Test all endpoints independently.

### Phase 5: React Frontend

- Initialize the React and Vite application.
- Configure Tailwind CSS.
- Create the main application layout.
- Implement the upload interface.
- Implement image previews.
- Implement loading and error states.
- Implement prediction results.
- Ensure responsive design.

### Phase 6: Frontend and Backend Integration

- Connect React to FastAPI.
- Test image uploads.
- Display actual predictions.
- Display actual confidence scores.
- Handle API errors gracefully.
- Test repeated classification.

### Phase 7: Final Testing and Refinement

- Test the complete application.
- Test all three vehicle categories.
- Fix bugs.
- Improve responsiveness.
- Refine visual design.
- Verify that the original CNN remains unchanged.

### Phase 8: Documentation

- Create the README.md.
- Document installation.
- Document backend and frontend setup.
- Document API endpoints.
- Explain model requirements.
- Include instructions for running the application locally.
- Document known limitations.

Do not skip phases.

Before moving to another phase, ensure the previous phase is working.

Do not begin frontend development around unverified or simulated predictions.

## 13. Documentation Requirements

Create a comprehensive README.md containing:

- Project overview.
- Application features.
- Technology stack.
- Project structure.
- Installation instructions.
- Backend setup.
- Frontend setup.
- How to run the application.
- Model architecture overview.
- Image preprocessing requirements.
- Class-label mapping.
- API endpoint documentation.
- Testing instructions.
- Known limitations.
- Example screenshots where available.

Include clear commands for Linux development environments.

Do not include fabricated performance metrics.

## 14. Code Quality Standards

### Python

- Follow PEP 8 conventions.
- Use type hints.
- Use meaningful function and class names.
- Keep functions focused and reusable.
- Handle exceptions explicitly.
- Avoid unnecessary global variables.
- Separate configuration from application logic.
- Write appropriate unit tests.

### TypeScript and React

- Use functional components and React hooks.
- Use TypeScript types and interfaces.
- Keep components small and reusable.
- Separate API communication from UI components.
- Avoid unnecessary state duplication.
- Use accessible HTML elements.
- Maintain consistent formatting.
- Write maintainable components.

## 15. Final Expectations

The finished application must:

- Use the actual trained CNN.
- Reconstruct the exact architecture from the original notebook.
- Load the existing trained weights successfully.
- Reproduce the original image preprocessing.
- Correctly map predictions to Bus, Truck, and Motorcycle.
- Have a functional FastAPI backend.
- Have a polished React frontend.
- Work locally without unnecessary external services.
- Be responsive and accessible.
- Have clean and maintainable source code.
- Include complete setup documentation.
- Be ready for a professional AI/ML project demonstration.

## 16. Non-Negotiable Rules

1. The original Jupyter Notebook is the primary source of truth for model architecture, training preprocessing, and class mapping.
2. The `.pth` file is the source of truth for the trained model weights.
3. Never retrain, replace, or modify the original trained model.
4. Never guess architecture details, image dimensions, normalization values, or class ordering.
5. Never fabricate predictions, confidence scores, or model performance metrics.
6. Verify real inference before building the frontend around it.
7. Keep the original notebook and checkpoint intact.
8. Build incrementally and test each development phase.
9. Prioritize prediction correctness, reliability, maintainability, and usability over unnecessary visual complexity.
10. Keep your responsesconcise and to the point, unless asked otherwise
11. Always tell me when you are done implementing anything