# Cahier des charges — The Smart City

**Projet unique de cours IoT & Machine Learning · ESP32 + Wokwi + HiveMQ Cloud**  
Version : 2026-12-21 · Groupe : 07 · Document de conception et de validation

## 1. Objet, périmètre et choix d’architecture

Ce dossier regroupe les exigences du cours en **un seul projet Wokwi Smart City** et son dashboard. La ville comprend **dix projets IoT/ML, sept districts et vingt et un systèmes contrôlables** dans l’application React. Le firmware est une maquette unique : les actionneurs logiques du dashboard sont mappés sur des sorties physiques partagées, sans prétendre simuler chaque equipment réel.

Choix retenus :

- **Wokwi** : un ESP32 DevKit V1, des capteurs et substituts documentés ;
- **HiveMQ Cloud** : broker MQTT authentifié en TLS pour le mode réel ;
- **deux modes** : simulation locale sans broker et commandes MQTT réelles ;
- **dashboard React/Vite** : simulation hors ligne par défaut, proxy MQTT local optionnel ;
- **aucune intégration AWS implémentée**. HiveMQ Cloud est le broker choisi ; la persistance et l’inférence ML de production restent à déployer sur une infrastructure équivalente.

> **État de validation (2026-12-21)** : le dashboard passe TypeScript, le build de production et des smoke tests DOM desktop (1280×800) et mobile (390×844), avec un canvas, 21 pins et quatre onglets, sans erreur JavaScript. Le firmware ESP32 compile en mode simulation et en mode MQTT avec Arduino CLI ; le diagramme passe le linter Wokwi. La simulation Wokwi CLI n’a pas été exécutée faute de `WOKWI_CLI_TOKEN`, et aucune connexion HiveMQ réelle n’a été effectuée faute d’identifiants. Ces deux intégrations restent donc à valider séparément ; les cases non vérifiées ne sont pas présumées réussies.

## 2. Exigences communes obligatoires

| Composante | Attendu obligatoire |
|---|---|
| Perception | Au moins **6 capteurs distincts**, hors RFID, et au moins **3 actionneurs** par projet. Les afficheurs sont des sorties de visualisation. |
| Edge / Fog | ESP32 simulé ou Raspberry Pi physique ; règles locales et mode manuel. Le Pi sous Linux n’est pas simulé comme tel dans Wokwi. |
| Réseau | MQTT bidirectionnel avec **TLS** ; HTTPS pour l’API et le dashboard. |
| Cloud | AWS ou équivalent ; base persistante et historique horodaté. |
| Sécurité | RFID de démonstration, rôles, authentification et journal des accès. |
| Machine Learning | Dataset, baseline, modèle entraîné, évaluation et inférence intégrée. |
| Interface | Dashboard responsive : mesures, historique, commandes, alertes et prédictions. |

Architecture de référence :

```text
Capteurs → Acquisition ESP32/Pi → MQTT/TLS → Backend + base persistante
                                      → ML → Dashboard HTTPS
Commandes : dashboard/API → contrôle des droits → MQTT → actionneur → accusé
Les règles locales gardent la priorité ; le modèle ML conseille.
```

### 2.1 Étude préalable et dimensionnement

Fournir un historique sourcé, un état de l’art, la comparaison de deux solutions, les fiches techniques (plage, précision, interface, tension, consommation), la disponibilité, le budget et les schémas. Pondération suggérée : précision 20 %, compatibilité 20 %, coût 20 %, disponibilité/consommation/programmation/fiabilité 10 % chacune.

Budget de première année :

```text
investissement
+ 12 × coût Cloud mensuel
+ puissance moyenne (W) × 8,76 × tarif (DH/kWh)
+ maintenance annuelle (DH)
```

À 5 s par message : **17 280 messages/jour**, soit au moins **103 680 valeurs/jour pour six capteurs**. Les budgets des fiches excluent la carte et le Cloud et restent à vérifier avec les fournisseurs.

## 3. Les dix projets du cours

Les numéros et les intitulés suivent `iot cours.pdf`. Les substituts Wokwi sont autorisés s’ils sont documentés ; ils ne dispensent pas des fiches techniques et des tests matériel lorsque ceux-ci sont demandés.

| # | Projet et district | Capteurs demandés | Actionneurs / RFID | Objectif ML et validation | Budget indicatif / tests |
|---|---|---|---|---|---|
| 01 | **Smart Home — Maison intelligente**, Meadow Row | DHT22, LDR, PIR, HC-SR04, MQ-2 simulé, contact magnétique | LED, ventilateur, servo, buzzer ; badge résident/invité | Occupation à 15 min ; régression logistique puis Random Forest ; F1, rappel, matrice de confusion | 350–650 DH ; obscurité, présence, badge refusé, alerte synthétique |
| 02 | **Smart Agriculture — Serre intelligente**, Glass Fields | DHT22, humidité capacitive du sol, LDR, HC-SR04 niveau, débitmètre, BMP180 | Pompe supervisée ou LED, ventilateur, servo ; opérateur/agronome | Humidité du sol à 30 min ; régression linéaire puis Random Forest Regressor ; MAE/RMSE | 450–850 DH ; sol sec, réservoir vide, erreur de prévision |
| 03 | **Smart Store — Magasin intelligent**, Civic Heart | Cellule de charge + HX711, HC-SR04 remplissage, PIR, DHT22, LDR, IR | LED, servo, buzzer, afficheur ; employé/responsable | Stock à 24 h ; moyenne mobile puis Random Forest ; MAE en unités, rappel des ruptures | 400–750 DH ; retrait, ajout, seuil, accès refusé |
| 04 | **Smart Studio — Studio intelligent**, Civic Heart | Son relatif, DHT22, LDR, PIR, BMP180, MPU6050 | LED RGB, ventilateur, servo ; utilisateur/gestionnaire | Classer le mode d’activité ; arbre de décision puis Random Forest ; F1 macro, matrice de confusion | 350–700 DH ; trois modes et erreurs ; aucun enregistrement audio |
| 05 | **Smart Parking — Parking intelligent**, Transit Court | HC-SR04 occupation, IR passage, PIR, LDR, DHT22, contact barrière | Servo, LED, buzzer, LCD ; abonné/gestionnaire | Places libres à 30 min ; persistance puis Random Forest ; MAE/RMSE | 450–800 DH ; parking plein, place libérée, badge inconnu |
| 06 | **Smart Health — Espace de soins connecté**, Civic Heart | DHT22, LDR, PIR, son, CO₂, contact ouverture | LED, ventilateur, buzzer, LCD ; personnel fictif | Anomalies de confort ; seuils puis Isolation Forest ; précision, rappel, F1 | 500–1000 DH ; anomalies synthétiques, absence de données personnelles ; pas de diagnostic clinique |
| 07 | **Smart School — École intelligente**, Civic Heart | DHT22, LDR, PIR, son, CO₂, HC-SR04 passages | LED, ventilateur, buzzer, LCD ; enseignant/gestionnaire fictif | Occupation de salle à 15 min ; régression logistique puis arbre de décision ; F1, rappel | 450–950 DH ; salle vide, occupée, données manquantes |
| 08 | **Smart Factory — Usine intelligente**, Foundry Yards | MPU6050, DS18B20, HC-SR04 position, cellule + HX711, IR comptage, courant | LED, servo, buzzer, LCD ; opérateur/maintenance | Fonctionnement atypique ; seuils puis Isolation Forest ; F1 et taux de fausses alertes | 550–1100 DH ; objets non conformes et anomalies synthétiques |
| 09 | **Smart Energy — Énergie intelligente**, Solar Ridge | Courant, tension, LDR, DS18B20, PIR, MPU6050 inclinaison | LED charges fictives, servo, ventilateur ; gestionnaire énergie | Puissance à 15 min ; persistance puis régression linéaire ou Random Forest ; MAE en W, RMSE | 450–950 DH ; variation de charge simulée, aucune connexion secteur |
| 10 | **Smart Environment — Station environnementale**, Air Garden | DHT22, BMP180, LDR, pluie, présence, particules, anémomètre | LED, buzzer, servo, LCD ; maintenance | Température à 1 h ; persistance puis Random Forest Regressor ; MAE °C/RMSE | 550–1200 DH ; données manquantes, variations synthétiques, prévision |

Pour chaque projet, remettre aussi : schéma électronique, scénario UML, dataset, notebook, modèle, dashboard connecté et preuves des tests communs.

## 4. Materiel et câblage du projet Wokwi unique

### 4.1 Convention de sécurité

- Carte : `wokwi-esp32-devkit-v1` ; les pins `D6` à `D11` ne sont **pas exposés** sur cette carte.
- Les nombres GPIO du sketch correspondent aux pins Wokwi indiqués ci-dessous.
- Ne jamais appliquer 5 V directement à une entrée ESP32. L’ECHO du HC-SR04 de parking passe par un diviseur **1 kΩ / 1,8 kΩ**, soit environ 3,2 V pour une entrée à 5 V.
- Le câblage `DOUT→D35` du MQ-2 est une convention de **simulation Wokwi**, pas une garantie pour du matériel physique : un MQ-2 alimenté en 5 V peut aussi avoir un DOUT à 5 V. Prévoir un niveleur/diviseur validé pour DOUT ou AOUT avant tout branchement physique.
- Les modules relais Wokwi sont configurés en `pnp` pour que `IN=HIGH` sélectionne `NO` dans la simulation. Vérifier la logique et les seuils du module physique avant tout branchement.
- Les sorties 74HC595 sont des sorties numériques : les niveaux de luminosité du dashboard sont convertis en état allumé/éteint sur la maquette. Pour du matériel, vérifier aussi la compatibilité 3,3 V/5 V des entrées DS/SHCP/STCP et des relais.
- Les signaux PIR, LCD I2C, TRIG du HC-SR04 et PWM du servo doivent être vérifiés selon la fiche technique du module ; utiliser un niveleur lorsque leur niveau haut dépasse 3,3 V.
- Maquettes basse tension supervisée uniquement ; fumée et anomalies dangereuses sont simulées.

### 4.2 Tableau de câblage

| Composant | Alimentation / masse | Signal et resistance | Rôle |
|---|---|---|---|
| DHT22 | VCC→3V3, GND→GND | SDA→D4 ; 10 kΩ entre D4 et 3V3 | température/humidité |
| PIR | VCC→VIN, GND→GND | OUT→D27 (niveleur pour matériel 5 V) | présence |
| LDR | VCC→3V3, GND→GND | AO→D34 | luminosité |
| MQ-2 | VCC→VIN, GND→GND | DOUT→D35 (Wokwi ; niveleur pour matériel 5 V) | seuil gaz simulé (indice relatif) |
| DS18B20 | VCC→3V3, GND→GND | DQ→D26 ; 4,7 kΩ vers 3V3 | température moteur |
| MPU6050 | VCC→3V3, GND→GND | SDA→D21, SCL→D22 | vibrations, I2C 0x68 |
| BMP180 | 3.3V→3V3, GND→GND | SDA→D21, SCL→D22 | pression, I2C 0x77 |
| LCD1602 I2C | VCC→VIN, GND→GND | SDA→D21, SCL→D22 (vérifier les pull-ups 3,3 V/5 V) | adresse 0x27 |
| HC-SR04 parking | VCC→VIN, GND→GND | TRIG→RX2/GPIO16 ; ECHO→TX2/GPIO17 via diviseur | distance parking |
| Potentiomètre cuve | VCC→3V3, GND→GND | SIG→D32 | substitut documenté du niveau |
| Potentiomètre sol | VCC→3V3, GND→GND | SIG→VP/GPIO36 | substitut humidité capacitive |
| Potentiomètre vent | VCC→3V3, GND→GND | SIG→VN/GPIO39 | substitut anémomètre |
| MFRC522 | 3.3V→3V3, GND→GND | RST→D33 ; MISO→D19 ; MOSI→D23 ; SCK→D18 ; SDA→D5 | RFID SPI |
| 74HC595 | VCC→VIN, GND→GND ; OE→GND ; MR→3V3 | DS→D25, SHCP→D13, STCP→D14 (compatibilité de niveau à vérifier) | extension de 8 sorties |
| LED HOME/FACTORY/AGRI/ENERGY/CIVIC/STREET | cathode C→GND | Q0…Q5 via résistances 330 Ω | six districts |
| Relais pompe / ventilateur | VCC→VIN, GND→GND | Q6/Q7→IN ; COM→VIN ; NO→LED de charge via 330 Ω | pompage / ventilation |
| Servo barrière | V+→VIN, GND→GND | PWM→D15 | barrière/porte simulée |
| Buzzer | pin 1→GND | pin 2→D12 | alerte sonore |

`diagram.json` contient **39 composants et 100 connexions**. `scripts/generate_wokwi_diagram.py` le régénère et vérifie les identifiants, les pins et l’absence des GPIO6–11. Le linter Wokwi peut signaler des avis `unsupported-part` pour certains types du registre ; ces avis ne sont pas des erreurs de compilation et doivent être vérifiés dans l’éditeur Wokwi.

Le LCD1602 est initialisé avec `pins:"i2c"`, l’adresse I2C `0x27` et la bibliothèque `LiquidCrystal_I2C`, puis affiche le mode (`SIM` ou `MQTT`) ainsi que la température et l’humidité. Le sketch lit le groupe de capteurs toutes les **2,5 s**, pour respecter le délai minimal du DHT22. Le firmware demande explicitement une résolution ADC de **12 bits**.

Les potentiomètres Wokwi ont un attribut de contrôle normalisé entre **0 et 1023**, mais ce n’est pas la plage brute de l’ADC ESP32 : dans le simulateur ESP32, le contrôle est mis à l’échelle sur `analogRead()` **0–4095**. Un test de référence avec le projet Wokwi public `467629874535751681` a donné 0 à `Home`, 4095 à `End` et environ 408 après un cran `PageUp` depuis `Home` (`https://wokwi.com/projects/467629874535751681`). Les valeurs initiales 638/512/350 correspondent donc approximativement à **62 % de cuve**, **50 % de sol** et **14 km/h de vent** (et non 14 % de l’échelle de 40 km/h). Sur du matériel réel, l’ADC est non linéaire : utiliser `analogReadMilliVolts()` et une calibration si une mesure précise est nécessaire.

> **Sécurité matériel à vérifier avant une réalisation physique** : la maquette Wokwi utilise `DOUT` du MQ-2 pour éviter l’entrée analogique 5 V, mais cela ne rend pas nécessairement `DOUT` compatible avec un ESP32. Sur du matériel physique, ne relier ni AOUT ni DOUT à 5 V directement à un GPIO : utiliser un diviseur/niveleur validé. Les modules PIR, LCD, relais, servo et le 74HC595 exigent aussi de vérifier leurs seuils 3,3 V/5 V ; pour un 74HC595 alimenté en 5 V, `MR` doit être au niveau haut du rail de la puce. Les diviseurs du HC-SR04 et les maquettes basse tension ne constituent pas une certification de sécurité électrique.

### 4.3 Substitutions et extensions matérielles

Le projet compact utilise un HC-SR04 pour le parking et un potentiomètre pour la cuve. Pour le projet Agriculture complet, ajouter un second HC-SR04 ou un capteur de niveau compatible, avec la même protection 3,3 V, et relier son signal à une entrée libre après recalcul du plan de pins. Les potentiomètres remplacent également l’humidité capacitive et l’anémomètre dans la simulation. Le MQ-2 utilise son seuil numérique `DOUT` pour l’alerte ; la valeur `gas` publiée est un indice relatif de démonstration, pas une mesure ppm calibrée. Les valeurs synthétiques CO₂, bruit, file, occupation et courant sont explicitement indicatives.

Les pins D12 et D15 sont des pins de strap ; le sketch les initialise à LOW. Pour du matériel physique, vérifier le boot et utiliser si nécessaire un expandeur I2C plutôt que de modifier arbitrairement ces pins.

## 5. Firmwares et deux modes

### 5.1 Simulation Wokwi

1. Créer **un seul** projet ESP32 Arduino dans Wokwi.
2. Copier le contenu de `wokwi/diagram.json` dans l’onglet Diagram.
3. Copier le contenu de `wokwi/sketch.ino` dans `sketch.ino`.
4. Installer les bibliothèques de `wokwi/libraries.txt`. Utiliser **ArduinoJson 6.x** pour `StaticJsonDocument`.
5. Laisser `REAL_MQTT=0` et lancer la simulation. Le moniteur série est à **115200 baud**.
6. Les composants sont prévus pour être lus ou commandés dans le simulateur ; ce comportement doit être confirmé dans Wokwi. Le scénario `scenario.yaml` fournit un test boot → commande → déduplication → télémétrie pour la CLI, mais il n’a pas été exécuté sans jeton CI.

Exemple de commande JSON dans le moniteur série :

```json
{"device":"smart-city-esp32","action":"set_system","system":"home-lights","commandId":"demo-1","value":{"on":true,"level":0.8}}
```

Autres actions : `set_target` avec `value.target`, `set_time` avec `value.time` (`day`, `dusk` ou `night`), et `reset` (tous les systèmes logiques sont mis hors tension). Un `commandId` non vide est dédupliqué en mémoire : une nouvelle commande avec le même identifiant renvoie `duplicate` au lieu de réappliquer l’action. Le retour à la ligne est important pour le parseur Serial.

### 5.2 Mode MQTT réel

1. Créer un cluster HiveMQ Cloud et vérifier les ports affichés : Starter utilise couramment MQTTS 8883 et WebSocket 8884 ; Enterprise peut utiliser MQTTS 8883 et WSS 443.
2. Créer un utilisateur de test dans le tableau de bord HiveMQ. Ne jamais coller son mot de passe dans le chat, le dépôt, `diagram.json`, `sketch.ino` ou un projet Wokwi public.
3. Pour le firmware, copier `secrets.h.example` vers `secrets.h` localement, renseigner les macros et passer `REAL_MQTT=1`.
4. Fournir le certificat CA et conserver `MQTT_TLS_INSECURE=0` pour un usage réel. Le WiFi Wokwi simulé utilise `Wokwi-GUEST`, mot de passe vide, canal 6. Le gateway public est surveillé : ne pas y envoyer de données sensibles.
5. Pour le dashboard, copier `.env.example` vers `.env`, renseigner les variables **serveur** localement, puis lancer `npm run mqtt-proxy` et `npm run dev`. Le navigateur appelle uniquement `/api/mqtt` sur la même origine.

Le sketch utilise une Last Will `status` en QoS 1, une reconnexion et un identifiant de commande pour la déduplication. Avec la bibliothèque PubSubClient 2.8, les publications du firmware sont en **QoS 0**, tandis que l’abonnement à `commands` est demandé en **QoS 1** ; le proxy du dashboard publie ses commandes en QoS 1. Ne pas présenter les publications du firmware comme QoS 1. Les ACL par appareil doivent être configurées côté broker.

## 6. Contrat MQTT

Préfixe par défaut : `iot/groupe07`.

| Topic | Direction | Contenu |
|---|---|---|
| `telemetry` | ESP32 → broker | mesures JSON, device, timestamp |
| `status` | ESP32 → broker | online, RSSI, uptime, mode ; Last Will hors ligne |
| `alerts` | ESP32 → broker | rule, text, district, severity |
| `rfid` | ESP32 → broker | UID fictif, holder, role, scope, allowed |
| `predictions` | modèle/backend → broker | résultat, version, horizon, timestamp |
| `commands` | dashboard/API → ESP32 | commande autorisée et identifiant unique |
| `ack` | ESP32 → broker | commandId, system, status |

Exemple de commande :

```json
{
  "device": "smart-city-esp32",
  "action": "set_system",
  "system": "home-lights",
  "commandId": "cmd-123",
  "value": { "on": true, "level": 0.75 }
}
```

Les commandes avec un `device` différent sont ignorées. Les systèmes connus sont les 21 identifiants de `src/data.ts`. Le proxy écoute sur `127.0.0.1` par défaut et n’accepte en publication dashboard que `commands` ; les sept suffixes du contrat restent lisibles via le broker. Il refuse les topics arbitraires et ne doit pas être exposé directement sans authentification et durcissement.

Badges de démonstration du reader (`Meadow Row door`) :

| UID fictif | Holder / rôle | Portée et résultat |
|---|---|---|
| `01:02:03:04` | Demo resident / Resident | Autorisé pour `Meadow Row door` ; ouvre la porte pendant 5 s |
| `11:22:33:44` | Demo operator / Operator | Badge authentifié pour `Glass Fields pump`, refusé à cette porte |
| `55:66:77:88` | Demo manager / Manager | Badge authentifié pour `Civic Heart access`, refusé à cette porte |
| `AA:BB:CC:DD` ou UID inconnu | Unregistered | Refus, alerte sonore et événement journalisé |

Chaque événement `rfid` contient `authenticated`, `allowed`, `role`, `scope` et un timestamp. Le firmware conserve aussi un journal circulaire local de 16 événements et l’imprime sur Serial ; la persistance durable et l’authentification restent à implémenter côté backend.

## 7. API, persistance et sécurité

Endpoints REST à implémenter pour la version cloud :

```text
GET  /api/measurements/history   historique filtré par période
GET  /api/predictions            prédictions et scores
POST /api/commands               commande après contrôle des droits
POST /api/auth/login             authentification
GET  /api/events                 journal des événements
```

Modèle minimal : `devices(id,name,last_seen)`, `measurements(id,device_id,sensor,value,unit,timestamp)`, `users(id,role,password_hash)`, `cards(id,user_id,active)`, `events(id,device_id,type,timestamp)`, `commands(id,device_id,status)`, `predictions(id,device_id,model_version,value,timestamp)`. Prévoir clés étrangères, index temporels et sauvegardes, ou équivalents NoSQL.

Alternative cloud documentée par le cours : Mosquitto + FastAPI ou Node-RED + PostgreSQL + Nginx/TLS sur serveur Cloud ; ThingBoard est également possible si stockage et échanges sont démontrés. **Cette extension n’implémente pas cette base ni cette API réelle.**

Règles de sécurité :

- badges fictifs, révocation, rôles et contrôle côté serveur ; l’UID RFID seul est insuffisant ;
- TLS avec validation des certificats, secrets hors dépôt, accès limités et sauvegardes ;
- ne publier ni secrets ni données personnelles ;
- le proxy Node ne journalise pas les options de connexion et ne renvoie aucun identifiant au navigateur ;
- les variables `VITE_*` ne doivent jamais contenir de mot de passe ou de clé.

## 8. Machine Learning obligatoire

Démarche expérimentale pour chaque tâche :

1. Définir la cible et l’horizon de prédiction.
2. Collecter des mesures horodatées ou générer des données synthétiques clairement identifiées.
3. Nettoyer, traiter les valeurs manquantes et créer des variables retardées.
4. Éviter la fuite de données : variables calculées à partir du passé uniquement ; transformations ajustées sur l’entraînement.
5. Séparer chronologiquement entraînement 70 %, validation 15 %, test 15 %.
6. Comparer une baseline simple et un modèle ML.
7. Évaluer sur le test jamais utilisé pour l’ajustement.
8. Déployer le modèle versionné et afficher valeur, horizon, date et version.

Indicateurs : régression MAE/RMSE et comparaison à la persistance ou à la moyenne ; classification précision/rappel/F1/matrice de confusion ; anomalies précision/rappel/F1 sur anomalies de test annotées. Suivre latence, données manquantes, version, dérive et journalisation. En cas de données insuffisantes, afficher « indisponible » et conserver les règles locales.

Livrables ML : notebook reproductible, dataset et dictionnaire des variables, comparaison des modèles, graphiques de validation, modèle sauvegardé, code d’inférence et démonstration sur données inédites. **Les valeurs `local-rules-v1` du sketch sont une heuristique transparente, pas un modèle scikit-learn entraîné.** Les notebooks, datasets et estimateurs de production restent à fournir.

## 9. Livrables et statut

Le cours demande : rapport PDF, schémas, code embarqué/backend/frontend, projet Wokwi ou maquette, scripts BDD, notebook ML, documentation API/MQTT, dashboard déployé, rapport de tests et vidéo.

| Livrable | État dans ce workspace |
|---|---|
| Application 3D et dashboard responsive | Implémentée ; TypeScript, build de production et smoke tests DOM desktop/mobile validés le 2026-12-21 |
| Cahier des charges, câblage, `diagram.json`, `sketch.ino` | Fichiers présents ; JSON/linter et compilations Arduino CLI des deux modes validés |
| Guide d’import, libraries et scénario de test | `wokwi/README.md`, `wokwi/libraries.txt` et `wokwi/scenario.yaml` présents ; scénario YAML valide, non exécuté |
| Simulation et commandes réelles | Codes des deux modes présents et compilés ; simulation Wokwi et broker HiveMQ réel non testés ici |
| Base persistante, HTTPS et contrôle d’authentification | Contracts documentés ; implémentation cloud à réaliser |
| Datasets, notebooks, modèles entraînés et évaluation | À réaliser pour les dix tâches |
| Rapport PDF, rapport de tests et vidéo | À produire avec les preuves finales |

## 10. Critères d’acceptation et tests

- [ ] `diagram.json` est importé dans Wokwi sans erreur de pins ou de composant. *(JSON et linter validés ; import éditeur à faire.)*
- [x] Le sketch compile avec les bibliothèques indiquées en modes simulation et MQTT. *(Arduino CLI, ESP32 core 4.0.0.)*
- [ ] En simulation, les LED, le servo, les relais et le buzzer réagissent aux règles. *(À exécuter dans Wokwi.)*
- [ ] Une commande Serial modifie un système et produit un `ack`. *(Scénario fourni, non exécuté.)*
- [ ] En mode HiveMQ, le firmware publie `telemetry` et `status`. *(Nécessite identifiants et broker réels.)*
- [ ] Une commande sur `commands` modifie les sorties et produit un `ack`. *(Aller-retour réel non exécuté.)*
- [ ] Une alerte est publiée uniquement lors du franchissement du seuil. *(À vérifier en simulation.)*
- [x] Le dashboard compile et son proxy local refuse la connexion sans configuration. *(Build et statut proxy vérifiés ; proxy arrêté après test.)*
- [ ] Les deux modes simulation et MQTT réel sont documentés et testés. *(Documentation faite ; tests d’intégration restants.)*
- [ ] Les six capteurs, commandes, refus RFID, MQTT, HTTPS, persistance, déconnexion, latence et ML sont testés.
- [x] Aucun mot de passe, clé AWS ou autre secret n’est présent dans le dépôt. *(Analyse des fichiers et règles Git ignorées vérifiées.)*
