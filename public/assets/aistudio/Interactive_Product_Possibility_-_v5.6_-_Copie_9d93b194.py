import customtkinter as ctk
from PIL import Image
import os

# --- Import des données externes ---
from data_products import PRODUCT_FAMILIES
from data_options import OPTIONS

ctk.set_appearance_mode("light")


class AppRunipsys(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.NOZZLE_DEFAULT_COLOR = "#444444"
        self.NOZZLE_ALERT_COLOR = "#e74c3c"

        # --- Window ---
        self.title("Runipsys - Interactive Tool 2025")
        self.geometry("1300x900")
        self.configure(fg_color="#F5F5F3")

        # --- Material lists ---
        self.easytip_list = ["PP", "PP/EPDM", "PE", "EPDM", "TPE", "TPO", "TPU", "TPV"]
        self.techtip_list = [
            "SEBS", "ABS", "ABS/PA", "ABS/PC", "ASA", "ASA/PC",
            "PA6", "PA66", "PBT", "PBT/ASA", "PC", "PC/PBT",
            "PCTA", "PET", "SMA", "PMMA"
        ]
        self.liste_matieres = ["..."] + self.easytip_list + self.techtip_list

        # --- Multilingual texts (kept complete) ---
        self.textes = {
            "🇺🇸 English": {"home": "Home", "study": "New Study", "lang": "Language", "welcome": "Welcome",
                            "sub": "Make your choice in the menu to start", "input_t": "Data Input",
                            "btn_ok": "OK", "btn_reset": "RESET", "mode_total": "Total Vol.", "mode_unit": "Unit Vol.",
                            "mat_title": "1- Material / Resin", "data_title": "2- Injection Data",
                            "vol_lab": "Vol.", "nb_lab": "Nb Nozzles:", "eng_title": "3- Type of Energy",
                            "eng_list": ["...", "Hydraulic High Pressure", "Hydraulic Low Pressure", "Pneumatic", "NO Energy"],
                            "reg_title": "4- Regulation", "reg_list": ["...", "Monozone", "Multizone"],
                            "out_of_range": "Out of standard Range"},
            "🇫🇷 Français": {"home": "Accueil", "study": "Nouvelle Étude", "lang": "Langue", "welcome": "Bienvenue",
                             "sub": "Faites votre choix dans le menu pour débuter", "input_t": "Saisie des Données",
                             "btn_ok": "Valider", "btn_reset": "Réinitialiser", "mode_total": "Vol. Total",
                             "mode_unit": "Vol. Unitaire", "mat_title": "1- Matière / Résine",
                             "data_title": "2- Données d'Injection", "vol_lab": "Vol.", "nb_lab": "Nb Buses:",
                             "eng_title": "3- Type d'Énergie",
                             "eng_list": ["...", "Hydraulique Haute Pression", "Hydraulique Basse Pression", "Pneumatique", "SANS Énergie"],
                             "reg_title": "4- Régulation", "reg_list": ["...", "Monozone", "Multizone"],
                             "out_of_range": "Hors plage standard"},
            "🇩🇪 Deutsch": {"home": "Startseite", "study": "Neue Studie", "lang": "Sprache", "welcome": "Willkommen",
                           "sub": "Treffen Sie Ihre Wahl im Menü", "input_t": "Dateneingabe", "btn_ok": "OK",
                           "btn_reset": "ZURÜCKSETZEN", "mode_total": "Gesamtvol.", "mode_unit": "Einzelvol.",
                           "mat_title": "1- Material / Harz", "data_title": "2- Spritzgussdaten", "vol_lab": "Vol.",
                           "nb_lab": "Düsenanzahl:", "eng_title": "3- Energietyp",
                           "eng_list": ["...", "Hydraulik Hochdruck", "Hydraulik Niederdruck", "Pneumatisch", "OHNE Energie"],
                           "reg_title": "4- Regelung", "reg_list": ["...", "Einzonen", "Multizonen"],
                           "out_of_range": "Außerhalb des Standardbereichs"},
            "🇮🇹 Italiano": {"home": "Home", "study": "Nuovo Studio", "lang": "Lingua", "welcome": "Benvenuti",
                            "sub": "Fai la tua scelta nel menu", "input_t": "Inserimento Dati", "btn_ok": "OK",
                            "btn_reset": "RESET", "mode_total": "Vol. Totale", "mode_unit": "Vol. Unitario",
                            "mat_title": "1- Materiale / Resina", "data_title": "2- Dati di Iniezione", "vol_lab": "Vol.",
                            "nb_lab": "N. Ugelli:", "eng_title": "3- Tipo di Energia",
                            "eng_list": ["...", "Idraulica Alta Pressione", "Idraulica Bassa Pressione", "Pneumatica", "SENZA Energia"],
                            "reg_title": "4- Regolazione", "reg_list": ["...", "Monozona", "Multizona"],
                            "out_of_range": "Fuori dall'intervallo standard"},
            "🇪🇸 Español": {"home": "Inicio", "study": "Nuevo Estudio", "lang": "Idioma", "welcome": "Bienvenido",
                            "sub": "Haga su elección en le menú", "input_t": "Entrada de Datos", "btn_ok": "OK",
                            "btn_reset": "REINICIAR", "mode_total": "Vol. Total", "mode_unit": "Vol. Unitario",
                            "mat_title": "1- Material / Resina", "data_title": "2- Datos de Inyección", "vol_lab": "Vol.",
                            "nb_lab": "N. Boquillas:", "eng_title": "3- Tipo de Energía",
                            "eng_list": ["...", "Hidráulica Alta Presión", "Hidráulica Baja Presión", "Neumática", "SIN Energía"],
                            "reg_title": "4- Regulación", "reg_list": ["...", "Monozona", "Multizona"],
                            "out_of_range": "Fuera del rango estándar"},
            "🇵🇹 Português": {"home": "Início", "study": "Novo Estudo", "lang": "Idioma", "welcome": "Bem-vinde",
                             "sub": "Faça a sua escolha no menu", "input_t": "Entrada de Dados", "btn_ok": "OK",
                             "btn_reset": "REDEFINIR", "mode_total": "Vol. Total", "mode_unit": "Vol. Unitário",
                             "mat_title": "1- Material / Resina", "data_title": "2- Dados de Injeção", "vol_lab": "Vol.",
                             "nb_lab": "N. Bicos:", "eng_title": "3- Tipo de Energia",
                             "eng_list": ["...", "Hidráulica Alta Pressão", "Hidráulica Baixa Pressão", "Pneumática", "SEM Energia"],
                             "reg_title": "4- Regulação", "reg_list": ["...", "Monozona", "Multizona"],
                             "out_of_range": "Fora da faixa padrão"},
            "🇰🇷 한국어": {"home": "홈", "study": "새 연구", "lang": "언어", "welcome": "환영합니다",
                         "sub": "시작하려면 메뉴에서 선택하십시오", "input_t": "데이터 입력", "btn_ok": "확인",
                         "btn_reset": "초기화", "mode_total": "총 부피", "mode_unit": "단위 부피",
                         "mat_title": "1- 재료 / 수지", "data_title": "2- 사출 데이터", "vol_lab": "부피",
                         "nb_lab": "노zle 수:", "eng_title": "3- 에너지 유형",
                         "eng_list": ["...", "유압 고압", "유압 저압", "공압", "에너지 없음"],
                         "reg_title": "4- 온도 조절", "reg_list": ["...", "단일 영역", "다중 영역"],
                         "out_of_range": "표준 범위를 벗어남"},
            "🇨🇳 中文": {"home": "首页", "study": "新研究", "lang": "语言", "welcome": "欢迎",
                        "sub": "请在菜单中选择以开始", "input_t": "数据输入", "btn_ok": "确认", "btn_reset": "重置",
                        "mode_total": "总容积", "mode_unit": "单位容积", "mat_title": "1- 材料 / 树脂",
                        "data_title": "2- 注塑 data", "vol_lab": "容积", "nb_lab": "热咀数量:",
                        "eng_title": "3- 能源类型", "eng_list": ["...", "高压液压", "低压液压", "气动", "无能源"],
                        "reg_title": "4- 温控类型", "reg_list": ["...", "单区控温", "多区控温"],
                        "out_of_range": "超出标准范围"}
        }

        # --- Viscosity map & nozzle rules ---
        self.viscosity_map = {
            "PP": "LOW", "PP/EPDM": "LOW", "PE": "LOW", "EPDM": "LOW",
            "TPE": "LOW", "TPO": "LOW", "TPU": "LOW", "TPV": "LOW",
            "SEBS": "LOW", "ABS": "HIGH", "ABS/PA": "HIGH", "ABS/PC": "HIGH",
            "ASA": "HIGH", "ASA/PC": "HIGH", "PA6": "LOW", "PA66": "LOW",
            "PBT": "LOW", "PBT/ASA": "HIGH", "PC": "HIGH", "PC/PBT": "HIGH",
            "PCTA": "HIGH", "PET": "HIGH", "SMA": "HIGH", "PMMA": "HIGH"
        }

        self.nozzle_rules = {
            "LOW": [
                (10, 199, ("D", "2")),
                (200, 299, ("C", "2")),
                (300, 399, ("C", "1")),
                (400, 1499, ("B", "1")),
                (1500, 2499, ("A", "1")),
            ],
            "HIGH": [
                (10, 99, ("D", "2")),
                (100, 149, ("C", "2")),
                (150, 199, ("C", "1")),
                (200, 749, ("B", "1")),
                (750, 1249, ("A", "1")),
            ]
        }
 
        # --- Sidebar ---
        self.sidebar_frame = ctk.CTkFrame(self, width=220, corner_radius=0, fg_color="#2c3e50")
        self.sidebar_frame.grid(row=0, column=0, sticky="nsew")
        self.sidebar_frame.grid_propagate(False)
        ctk.CTkLabel(self.sidebar_frame, text="RUNIPSYS", text_color="#3498db",
                     font=ctk.CTkFont(size=22, weight="bold")).grid(row=0, column=0, padx=20, pady=(20, 30))
        ctk.CTkButton(self.sidebar_frame, text="Home", fg_color="transparent",
                      command=self.afficher_accueil, anchor="w").grid(row=1, column=0, padx=20, pady=5, sticky="ew")
        ctk.CTkButton(self.sidebar_frame, text="New Study", command=self.afficher_page_saisie,
                      fg_color="#3498db", anchor="w").grid(row=2, column=0, padx=20, pady=5, sticky="ew")
        self.lang_menu = ctk.CTkOptionMenu(self.sidebar_frame, values=list(self.textes.keys()),
                                            command=self.changer_langue)
        self.lang_menu.grid(row=11, column=0, padx=20, pady=10, sticky="s")

        # --- Main area ---
        self.main_frame = ctk.CTkFrame(self, corner_radius=20, fg_color="#FFFFFF",
                                       border_width=1, border_color="#E0E0E0")
        self.main_frame.grid(row=0, column=1, padx=30, pady=30, sticky="nsew")
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self.lang_menu.set("🇺🇸 English")
        self.afficher_accueil()

    def afficher_choix_famille(self):
        self.nettoyer_cadre()

        # --- Récupération des valeurs ---
        material = self.c_mat.get()
        volume = self.res_val.cget("text")
        energy = self.c_energy.get()
        heating = self.c_reg.get()

        viscosity = self.viscosity_map.get(material, "LOW")
        nozzle, cls = self.determine_nozzle_and_class(volume, viscosity)

        # --- Ligne du haut : résumé + titre ---
        top_frame = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        top_frame.pack(fill="x", padx=20, pady=(20, 10))

        # Résumé à gauche
        resume_frame = ctk.CTkFrame(top_frame, fg_color="#f0f0f0", corner_radius=10)
        resume_frame.grid(row=0, column=0, sticky="nw")

        ctk.CTkLabel(resume_frame, text=f"Material: {material}",
                     font=ctk.CTkFont(size=16)).pack(anchor="w", padx=10, pady=2)
        ctk.CTkLabel(resume_frame, text=f"Vol/pt: {volume} cm³",
                     font=ctk.CTkFont(size=16)).pack(anchor="w", padx=10, pady=2)
        ctk.CTkLabel(resume_frame, text=f"Energy: {energy}",
                     font=ctk.CTkFont(size=16)).pack(anchor="w", padx=10, pady=2)
        ctk.CTkLabel(resume_frame, text=f"Heating: {heating}",
                     font=ctk.CTkFont(size=16)).pack(anchor="w", padx=10, pady=2)
        ctk.CTkLabel(resume_frame, text=f"Nozzle: {nozzle}",
                     font=ctk.CTkFont(size=16, weight="bold"),
                     text_color="#3498db").pack(anchor="w", padx=10, pady=2)

        # Titre à droite, aligné en haut
        title = ctk.CTkLabel(
            top_frame,
            text="Choose your Range",
            font=ctk.CTkFont(size=42, weight="bold")
        )
        title.grid(row=0, column=1, padx=60, sticky="n")

        # --- Boutons familles ---
        container = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        container.pack(pady=10)

        for family in PRODUCT_FAMILIES.keys():
            btn = ctk.CTkButton(
                container,
                text=family,
                width=300,
                height=60,
                fg_color="#3498db",
                command=lambda f=family: self.afficher_fiche_produit(f)
            )
            btn.pack(pady=10)

    # ----------------- Utilities -----------------

    def nettoyer_cadre(self):
        for w in self.main_frame.winfo_children():
            w.destroy()

    def changer_langue(self, choix):
        self.afficher_accueil()

    # ----------------- Home -----------------

    def afficher_accueil(self):
        self.nettoyer_cadre()
        t = self.textes[self.lang_menu.get()]
        try:
            path_logo = os.path.join(os.path.dirname(__file__), "logo_runipsys.png")
            img = ctk.CTkImage(light_image=Image.open(path_logo), size=(400, 120))
            ctk.CTkLabel(self.main_frame, image=img, text="").pack(pady=(120, 10))
        except Exception:
            pass
        ctk.CTkLabel(self.main_frame, text=t["welcome"],
                     font=ctk.CTkFont(size=24, weight="bold")).pack(pady=10)
        ctk.CTkLabel(self.main_frame, text=t["sub"],
                     font=ctk.CTkFont(size=15), text_color="#7f8c8d").pack()

    # ----------------- Form page -----------------

    def afficher_page_saisie(self):
        self.nettoyer_cadre()
        t = self.textes[self.lang_menu.get()]

        # header
        try:
            path_logo = os.path.join(os.path.dirname(__file__), "logo_runipsys.png")
            img_mini = ctk.CTkImage(light_image=Image.open(path_logo), size=(150, 45))
            ctk.CTkLabel(self.main_frame, image=img_mini, text="").pack(anchor="nw", padx=20, pady=10)
        except Exception:
            pass
        ctk.CTkLabel(self.main_frame, text=t["input_t"],
                     font=ctk.CTkFont(size=42, weight="bold"),
                     text_color="#3498db").pack(pady=10)

        # form container
        self.form_container = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        self.form_container.pack(pady=20, padx=40, fill="both")

        # GRID: col0 titles, col1 content, col2 checks
        self.form_container.grid_columnconfigure(0, weight=0, minsize=320)
        self.form_container.grid_columnconfigure(1, weight=1, minsize=680)
        self.form_container.grid_columnconfigure(2, weight=0, minsize=80)

        # ---------- STEP 1 ----------
        self.label_mat = ctk.CTkLabel(
            self.form_container,
            text=t["mat_title"],
            text_color="red",
            font=ctk.CTkFont(weight="bold", size=16)
        )
        self.label_mat.grid(row=0, column=0, sticky="w", pady=12)

        self.c_mat = ctk.CTkOptionMenu(
            self.form_container,
            values=self.liste_matieres,
            width=320,
            command=self.valider_etape_1
        )
        self.c_mat.set("...")
        self.c_mat.grid(row=0, column=1, sticky="w", padx=(0, 6))

        self.tech_frame = ctk.CTkFrame(self.form_container, fg_color="transparent")
        self.tech_frame.grid(row=0, column=1, sticky="e", padx=(0, 6))
        self.tech_box = ctk.CTkLabel(self.tech_frame, text="", width=110, height=30, corner_radius=8)
        self.tech_box.pack(side="left", padx=(0, 6))

        self.check_v = ctk.CTkLabel(self.form_container, text="", font=ctk.CTkFont(size=20))
        self.check_v.grid(row=0, column=2, sticky="w")

        # ---------- STEP 2 ----------
        self.mode_var = ctk.IntVar(value=0)

        self.label_step2 = ctk.CTkLabel(
            self.form_container,
            text=t["data_title"],
            text_color="#3498db",
            font=ctk.CTkFont(weight="bold", size=16)
        )

        self.v_frame = ctk.CTkFrame(
            self.form_container,
            fg_color="#F9F9F9",
            corner_radius=12,
            border_width=1,
            border_color="#D0D0D0",
            width=900,
        )
        self.v_frame.grid_propagate(True)

        # --- Ligne 1 : Total Vol ---
        ctk.CTkRadioButton(
            self.v_frame,
            text=t["mode_total"],
            variable=self.mode_var,
            value=0,
            command=self.toggle_mode
        ).grid(row=0, column=0, padx=8, pady=10, sticky="w")

        ctk.CTkLabel(self.v_frame, text=t["vol_lab"]).grid(row=0, column=1, padx=6)

        self.e_vol_total = ctk.CTkEntry(self.v_frame, width=70)
        self.e_vol_total.grid(row=0, column=2, padx=6)

        ctk.CTkLabel(self.v_frame, text="cm³").grid(row=0, column=3, padx=6)

        ctk.CTkLabel(self.v_frame, text=t["nb_lab"]).grid(row=0, column=4, padx=6)

        self.e_nb_nozzles = ctk.CTkEntry(self.v_frame, width=35)
        self.e_nb_nozzles.grid(row=0, column=5, padx=6)

        ctk.CTkLabel(self.v_frame, text="pts").grid(row=0, column=6, padx=6)

        # --- Ligne 2 : Unit Vol ---
        ctk.CTkRadioButton(
            self.v_frame,
            text=t["mode_unit"],
            variable=self.mode_var,
            value=1,
            command=self.toggle_mode
        ).grid(row=1, column=0, padx=8, pady=10, sticky="w")

        ctk.CTkLabel(self.v_frame, text=t["vol_lab"]).grid(row=1, column=1, padx=6)

        self.e_vol_unit = ctk.CTkEntry(
            self.v_frame,
            width=70,
            state="disabled",
            fg_color="#E0E0E0"
        )
        self.e_vol_unit.grid(row=1, column=2, padx=6)

        ctk.CTkLabel(self.v_frame, text="cm³/pt").grid(row=1, column=3, padx=6)

        # --- Résultat (flèche + valeur) ---
        self.arrow_label = ctk.CTkLabel(
            self.v_frame,
            text="➤",
            text_color="#27ae60",
            font=ctk.CTkFont(size=30)
        )
        self.arrow_label.grid(row=0, column=7, rowspan=2, padx=12)

        self.res_val = ctk.CTkLabel(
            self.v_frame,
            text="--",
            fg_color="#D3D3D3",
            width=100,
            height=44,
            corner_radius=6,
            font=ctk.CTkFont(size=16, weight="bold")
        )
        self.res_val.grid(row=0, column=8, rowspan=2, padx=8)

        ctk.CTkLabel(
            self.v_frame,
            text="cm³/Pt",
            font=ctk.CTkFont(weight="bold")
        ).grid(row=0, column=9, rowspan=2, padx=8)

        # --- Coche verte STEP 2 ---
        self.check_v_step2 = ctk.CTkLabel(
            self.form_container,
            text="",
            font=ctk.CTkFont(size=20)
        )

        # >>> ICI les binds, juste après la création des Entry <<<
        self.e_vol_total.bind("<KeyRelease>", lambda e: self.calculer_auto())
        self.e_nb_nozzles.bind("<KeyRelease>", lambda e: self.calculer_auto())
        self.e_vol_unit.bind("<KeyRelease>", lambda e: self.calculer_auto())

        # ---------- STEP 3 ----------
        self.label_step3 = ctk.CTkLabel(
            self.form_container,
            text=t["eng_title"],
            text_color="red",
            font=ctk.CTkFont(weight="bold", size=16)
        )
        self.c_energy = ctk.CTkOptionMenu(
            self.form_container,
            values=t["eng_list"],
            width=320,
            command=self.valider_etape_3
        )
        self.c_energy.set("...")
        self.check_v_eng = ctk.CTkLabel(self.form_container, text="", font=ctk.CTkFont(size=20))

        # ---------- STEP 4 ----------
        self.label_step4 = ctk.CTkLabel(
            self.form_container,
            text=t["reg_title"],
            text_color="red",
            font=ctk.CTkFont(weight="bold", size=16)
        )
        self.c_reg = ctk.CTkOptionMenu(
            self.form_container,
            values=t["reg_list"],
            width=320,
            command=self.valider_etape_4
        )
        self.c_reg.set("...")
        self.check_v_reg = ctk.CTkLabel(self.form_container, text="", font=ctk.CTkFont(size=20))

        # ---------- RESULT: Nozzle Score Bar (horizontal) ----------
        self.result_frame = ctk.CTkFrame(self.form_container, fg_color="transparent")

        self.nozzle_title = ctk.CTkLabel(
            self.result_frame,
            text="Nozzle Type",
            font=ctk.CTkFont(size=32, weight="bold")
        )
        self.nozzle_title.grid(row=0, column=0, pady=(20, 10), sticky="n")

        self.nozzle_bar = ctk.CTkFrame(self.result_frame, fg_color="transparent")
        self.nozzle_bar.grid(row=1, column=0, pady=(20, 10), sticky="w")
        self.result_frame.grid_columnconfigure(0, weight=1)

        # --- Alert frame (hidden by default) ---
        self.nozzle_alert_frame = ctk.CTkFrame(
            self.result_frame,
            fg_color="#fff3cd",
            corner_radius=8,
            border_width=1,
            border_color="#f5c6cb"
        )
        self.nozzle_alert_label = ctk.CTkLabel(
            self.nozzle_alert_frame,
            text="",
            text_color="#8a1f11",
            font=ctk.CTkFont(size=14, weight="bold")
        )
        self.nozzle_alert_label.pack(padx=12, pady=8)
        self.nozzle_alert_frame.grid(row=2, column=0, columnspan=10, pady=(10, 0), sticky="w")
        self.nozzle_alert_frame.grid_forget()

        self.nozzle_labels = {}
        for i, letter in enumerate(["A", "B", "C", "D"]):
            lbl = ctk.CTkLabel(
                self.nozzle_bar,
                text=letter,
                width=50,
                height=50,
                corner_radius=8,
                fg_color=self.NOZZLE_DEFAULT_COLOR,
                text_color="white",
                font=ctk.CTkFont(size=22, weight="bold")
            )
            lbl.grid(row=0, column=i, padx=8)
            self.nozzle_labels[letter] = lbl

        self.result_frame.grid_forget()

        # ---------- Bottom buttons ----------
        self.btn_f = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        self.btn_f.pack(side="bottom", pady=40)
        ctk.CTkButton(
            self.btn_f,
            text=t["btn_reset"],
            fg_color="#FF69B4",
            width=140,
            command=self.afficher_page_saisie
        ).pack(side="left", padx=15)
        self.btn_ok = ctk.CTkButton(
            self.btn_f,
            text=t["btn_ok"],
            fg_color="#bdc3c7",
            width=140,
            state="disabled"
        )
        self.btn_ok.pack(side="left", padx=15)

        # --- initial state: only step1 visible ---
        self.label_step2.grid_forget()
        self.v_frame.grid_forget()
        self.check_v_step2.grid_forget()
        self.label_step3.grid_forget()
        self.c_energy.grid_forget()
        self.check_v_eng.grid_forget()
        self.label_step4.grid_forget()
        self.c_reg.grid_forget()
        self.check_v_reg.grid_forget()
        self.result_frame.grid_forget()

    # ----------------- Step logic -----------------

    def valider_etape_1(self, choice):
        if choice != "...":
            tech, color = ("EASYTIP", "#27ae60") if choice in self.easytip_list else ("TECHTIP", "#e67e22")
            self.label_mat.configure(text_color="#3498db")
            self.tech_box.configure(text=tech, fg_color=color, text_color="white")
            self.check_v.configure(text="✅", text_color="#27ae60")

            self.label_step2.grid(row=1, column=0, sticky="w", pady=12, padx=(0, 10))
            self.v_frame.grid(row=1, column=1, sticky="w", padx=(0, 10), pady=6)
            self.check_v_step2.grid(row=1, column=2, sticky="w")

            for w in [self.label_step3, self.c_energy, self.check_v_eng,
                      self.label_step4, self.c_reg, self.check_v_reg]:
                try:
                    w.grid_forget()
                except Exception:
                    pass
            try:
                self.result_frame.grid_forget()
            except Exception:
                pass
            self.btn_ok.configure(state="disabled", fg_color="#bdc3c7")
        else:
            self.label_mat.configure(text_color="red")
            self.tech_box.configure(text="", fg_color="transparent")
            self.check_v.configure(text="")
            for w in [self.label_step2, self.v_frame, self.check_v_step2,
                      self.label_step3, self.c_energy, self.check_v_eng,
                      self.label_step4, self.c_reg, self.check_v_reg]:
                try:
                    w.grid_forget()
                except Exception:
                    pass
            try:
                self.result_frame.grid_forget()
            except Exception:
                pass
            self.btn_ok.configure(state="disabled", fg_color="#bdc3c7")

    def toggle_mode(self):
        if self.mode_var.get() == 0:
            self.e_vol_total.configure(state="normal", fg_color="white")
            self.e_nb_nozzles.configure(state="normal", fg_color="white")
            self.e_vol_unit.configure(state="disabled", fg_color="#E0E0E0")
        else:
            self.e_vol_total.configure(state="disabled", fg_color="#E0E0E0")
            self.e_nb_nozzles.configure(state="disabled", fg_color="#E0E0E0")
            self.e_vol_unit.configure(state="normal", fg_color="white")
        self.calculer_auto()

    def calculer_auto(self):
        try:
            if self.mode_var.get() == 0:
                v = float(self.e_vol_total.get().replace(',', '.')) if self.e_vol_total.get() else 0
                n = float(self.e_nb_nozzles.get().replace(',', '.')) if self.e_nb_nozzles.get() else 0
                res = v / n if n > 0 else 0
            else:
                res = float(self.e_vol_unit.get().replace(',', '.')) if self.e_vol_unit.get() else 0
        except Exception:
            res = 0

        if res > 0:
            self.res_val.configure(text=f"{res:.2f}", fg_color="#27ae60", text_color="white")
            self.check_v_step2.configure(text="✅", text_color="#27ae60")

            self.label_step3.grid(row=2, column=0, sticky="w", pady=12, padx=(0, 10))
            self.c_energy.grid(row=2, column=1, sticky="w", padx=(0, 10))
            self.check_v_eng.grid(row=2, column=2, sticky="w")
        else:
            self.res_val.configure(text="--", fg_color="#D3D3D3", text_color="black")
            self.check_v_step2.configure(text="")
            for w in [self.label_step3, self.c_energy, self.check_v_eng,
                      self.label_step4, self.c_reg, self.check_v_reg]:
                try:
                    w.grid_forget()
                except Exception:
                    pass
            try:
                self.result_frame.grid_forget()
            except Exception:
                pass
            self.btn_ok.configure(state="disabled", fg_color="#bdc3c7")

        try:
            if hasattr(self, "result_frame") and self.result_frame.winfo_ismapped():
                self.update_result_display()
        except Exception:
            pass

    def valider_etape_3(self, choice):
        if choice != "...":
            self.label_step3.configure(text_color="#3498db")
            self.check_v_eng.configure(text="✅", text_color="#27ae60")
            self.label_step4.grid(row=3, column=0, sticky="w", pady=12, padx=(0, 10))
            self.c_reg.grid(row=3, column=1, sticky="w", padx=(0, 10))
            self.check_v_reg.grid(row=3, column=2, sticky="w")
        else:
            self.label_step3.configure(text_color="red")
            self.check_v_eng.configure(text="")
            for w in [self.label_step4, self.c_reg, self.check_v_reg]:
                try:
                    w.grid_forget()
                except Exception:
                    pass
            self.btn_ok.configure(state="disabled", fg_color="#bdc3c7")
            try:
                self.result_frame.grid_forget()
            except Exception:
                pass

    def valider_etape_4(self, choice):
        if choice != "...":
            self.label_step4.configure(text_color="#3498db")
            self.check_v_reg.configure(text="✅", text_color="#27ae60")
            
            # Active le bouton OK + définit l’action
            self.btn_ok.configure(
            state="normal",
            fg_color="#27ae60",
            command=self.afficher_choix_famille   # ← ICI
        )

            self.update_result_display()
        
        else:
            self.label_step4.configure(text_color="red")
            self.check_v_reg.configure(text="")
            self.btn_ok.configure(state="disabled", fg_color="#bdc3c7")
            try:
                self.result_frame.grid_forget()
            except Exception:
                pass

    # ----------------- Nozzle logic & display -----------------

    def determine_nozzle_and_class(self, volume_cm3_per_pt, viscosity):
        try:
            v = float(volume_cm3_per_pt)
        except Exception:
            return ("!!", "!!")
        rules = self.nozzle_rules.get(viscosity, [])
        for mn, mx, pair in rules:
            if mn <= v <= mx:
                return pair
        return ("!!", "!!")

    def update_result_display(self):
        mat = self.c_mat.get() if hasattr(self, "c_mat") else "..."
        viscosity = self.viscosity_map.get(mat, "LOW")

        try:
            res_text = self.res_val.cget("text")
            volume = float(res_text.replace(',', '.')) if res_text not in ["--", ""] else 0
        except Exception:
            volume = 0

        nozzle, cls = self.determine_nozzle_and_class(volume, viscosity)

        # ensure result_frame visible so alert or selection can be shown
        if not self.result_frame.winfo_ismapped():
            self.result_frame.grid(row=4, column=0, columnspan=3, sticky="w", padx=(320, 0), pady=(20, 20))

        # compute dynamic bounds from rules
        rules = self.nozzle_rules.get(viscosity, [])
        if rules:
            mins = [mn for mn, mx, pair in rules]
            maxs = [mx for mn, mx, pair in rules]
            OUT_MIN = min(mins)
            OUT_MAX = max(maxs)
        else:
            OUT_MIN = None
            OUT_MAX = None

        # message base (translated)
        t = self.textes.get(self.lang_menu.get(), {})
        msg_base = t.get("out_of_range", "Out of standard Range")

        # Reset all nozzle labels to default appearance
        default_color = getattr(self, "NOZZLE_DEFAULT_COLOR", "#444444")
        for letter, lbl in self.nozzle_labels.items():
            lbl.configure(
                fg_color=default_color,
                text_color="white",
                font=ctk.CTkFont(size=22, weight="bold")
            )
            
        # --- ALERT: nozzle impossible or volume out of bounds ---
        rules = self.nozzle_rules.get(viscosity, [])
        if rules:
            mins = [mn for mn, mx, _ in rules]
            maxs = [mx for mn, mx, _ in rules]
            OUT_MIN = min(mins)
            OUT_MAX = max(maxs)
        else:
            OUT_MIN = None
            OUT_MAX = None

        alert_condition = (
            nozzle == "!!" or
            (OUT_MIN is not None and OUT_MAX is not None and volume != 0 and (volume < OUT_MIN or volume > OUT_MAX))
        )

        if alert_condition:
            # message traduit
            t = self.textes.get(self.lang_menu.get(), {})
            base = t.get("out_of_range", "Out of standard Range")
            bounds = f" ({OUT_MIN}–{OUT_MAX} cm³)" if OUT_MIN is not None else ""
            msg_full = f"{base}{bounds} — {volume:.2f} cm³"

            # afficher l’alerte
            self.nozzle_alert_label.configure(text=msg_full)
            self.nozzle_alert_frame.grid()

            # cacher les pastilles et le titre
            self.nozzle_bar.grid_remove()
            self.nozzle_title.grid_remove()

            # colorer la valeur
            self.res_val.configure(fg_color=self.NOZZLE_ALERT_COLOR, text_color="white")

            return  # STOP ICI

            # color result value as alert
            try:
                self.res_val.configure(fg_color=getattr(self, "NOZZLE_ALERT_COLOR", "#e74c3c"), text_color="white")
            except Exception:
                pass

            return

        # Not in alert: hide alert frame if visible and restore nozzle bar/title
        try:
            if hasattr(self, "nozzle_alert_frame") and self.nozzle_alert_frame.winfo_ismapped():
                self.nozzle_alert_frame.grid_forget()
        except Exception:
            pass

        try:
            if hasattr(self, "nozzle_bar") and not self.nozzle_bar.winfo_ismapped():
                self.nozzle_bar.grid()
            if hasattr(self, "nozzle_title") and not self.nozzle_title.winfo_ismapped():
                self.nozzle_title.grid(row=0, column=0, pady=(20, 10), sticky="n")
        except Exception:
            pass

        # color the selected nozzle if valid
        color_map = {
            "A": "#ff8c00",
            "B": "#ff8c00",
            "C": "#ff8c00",
            "D": "#ff8c00",
            "!!": getattr(self, "NOZZLE_ALERT_COLOR", "#e74c3c")
        }

        if nozzle in self.nozzle_labels:
            self.nozzle_labels[nozzle].configure(
                fg_color=color_map.get(nozzle, default_color),
                text_color="white",
                font=ctk.CTkFont(size=60, weight="bold")
            )

        # ensure result_frame is visible
        if not self.result_frame.winfo_ismapped():
            self.result_frame.grid(row=4, column=0, columnspan=3, sticky="w", padx=(320, 0), pady=(20, 20))


if __name__ == "__main__":
    app = AppRunipsys()
    app.mainloop()
