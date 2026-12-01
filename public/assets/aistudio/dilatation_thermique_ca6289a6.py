import customtkinter as ctk

# Configuration visuelle
ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

def calculer():
    try:
        # 1. On récupère les valeurs tapées
        longueur = float(entree_L.get())
        temp_initiale = float(entree_Ti.get())
        temp_finale = float(entree_Tf.get())
        delta_t = temp_finale - temp_initiale
        
        # 2. On choisit le bon coefficient (alpha)
        metal = menu_metal.get()
        if metal == "Acier":
            alpha = 12e-6  # 0.000012
        else:
            alpha = 8.6e-6 # 0.0000086 (Titane)
            
        # 3. Le calcul : ΔL = L0 * alpha * ΔT
        dilatation = longueur * alpha * delta_t
        
        # 4. On affiche le résultat
        resultat_label.configure(text=f"Dilatation : {dilatation:.4f} mm", text_color="#5fb8ff")
    except ValueError:
        resultat_label.configure(text="Erreur : Tapez des nombres !", text_color="red")

# --- Interface ---
app = ctk.CTk()
app.title("Calculateur de Dilatation Thermique")
app.geometry("450x450")

ctk.CTkLabel(app, text="DILATATION THERMIQUE", font=("Arial", 20, "bold")).pack(pady=20)

# Choix du métal
menu_metal = ctk.CTkOptionMenu(app, values=["Acier", "Titane"])
menu_metal.pack(pady=10)

# Champs de saisie
entree_L = ctk.CTkEntry(app, placeholder_text="Longueur initiale (mm)", width=250)
entree_L.pack(pady=10)

entree_Ti = ctk.CTkEntry(app, placeholder_text="Température initiale (°C)", width=250)
entree_Ti.pack(pady=10)

entree_Tf = ctk.CTkEntry(app, placeholder_text="Température finale (°C)", width=250)
entree_Tf.pack(pady=10)

# Bouton d'action
btn = ctk.CTkButton(app, text="CALCULER", command=calculer, fg_color="green", hover_color="darkgreen")
btn.pack(pady=20)

# Zone de résultat
resultat_label = ctk.CTkLabel(app, text="", font=("Arial", 16))
resultat_label.pack(pady=10)

app.mainloop()