Read and strictly follow all instructions in AGENTS.md.

We are beginning Phase 1: Project and Model Inspection.

I have provided two original files:

1. /home/terheer/Desktop/cnn-web-app/my_cnn.pth — my trained PyTorch CNN state dictionary.
2. /home/terheer/Desktop/cnn-web-app/cnnresnet (1).ipynb — my original CNN training notebook.

My CNN classifies vehicle images into Bus, Truck, and Motorcycle.

Carefully inspect both files.

First, examine the notebook to recover the exact model architecture, forward pass, image preprocessing, input dimensions, normalization, and class-to-index mapping.

Then inspect the checkpoint and compare its state dictionary keys and tensor dimensions against the architecture defined in the notebook.

Determine whether the original architecture can be reconstructed and whether the checkpoint loads successfully.

Also identify any inconsistencies, missing information, or potential problems.

Important restrictions:

- Do not retrain the model.
- Do not modify or overwrite the original checkpoint.
- Do not modify the original notebook.
- Do not invent missing information.
- Do not build the frontend yet.
- Do not proceed to the next phase without my approval.

At the end, provide a clear technical report containing your findings, proposed implementation approach, and any remaining questions.
