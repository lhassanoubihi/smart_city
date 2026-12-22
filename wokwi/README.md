# Smart City — un seul projet Wokwi

Ce dossier contient la maquette unique ESP32 + Wokwi et le firmware associé au
cahier des charges. Il ne crée pas dix projets Wokwi séparés.

## Fichiers à copier

| Fichier | Usage |
|---|---|
| `diagram.json` | Schéma unique : ESP32 DevKit V1, capteurs, RFID, LCD, 74HC595, LED, servo, buzzer et deux relais |
| `sketch.ino` | Firmware des règles locales, des commandes Serial/MQTT, des alertes et des badges fictifs |
| `libraries.txt` | Bibliothèques Arduino avec versions compatibles avec le build de référence |
| `CAHIER_DES_CHARGES.md` | Exigences communes, dix projets, câblage, contrat MQTT, ML, sécurité et tests |
| `scenario.yaml` | Scénario Wokwi CLI pour le boot, une commande, sa déduplication et une télémétrie |
| `secrets.h.example` | Modèle local pour le mode HiveMQ ; ne contient aucun identifiant réel |

## Import dans l’éditeur Wokwi

1. Créer **un seul** projet ESP32 Arduino, par exemple depuis le modèle ESP32.
2. Dans **Diagram**, remplacer le contenu par celui de `diagram.json`.
3. Dans **sketch.ino**, copier tout le contenu de `sketch.ino`.
4. Dans **Library Manager**, importer les lignes de `libraries.txt`, ou copier ce
   fichier dans l’onglet Libraries du projet. Les versions sont volontairement
   épinglées pour reproduire le build de référence.
5. Laisser `REAL_MQTT=0` pour la simulation locale et démarrer la simulation.
   Le moniteur série est configuré à **115200 baud**.

Les potentiomètres, le PIR, le HC-SR04, le DHT22, le BMP180, le DS18B20, le RFID
et les sorties sont des composants Wokwi manipulables. Le LCD1602 affiche le mode
et les mesures. Les 21 systèmes du dashboard sont des états logiques du firmware ;
les sorties physiques partagées ne prétendent pas représenter vingt et un appareils
distincts. Les substitutions et les extensions matérielles sont listées dans le
cahier des charges.

### Commande Serial

Envoyer une ligne JSON terminée par un retour à la ligne :

```json
{"device":"smart-city-esp32","action":"set_system","system":"home-lights","commandId":"demo-1","value":{"on":false,"level":0}}
```

Les actions prises en charge sont `set_system`, `set_target`, `set_time` et
`reset`. Un `commandId` non vide est dédupliqué en mémoire ; une répétition
renvoie `duplicate`. Les accusés sont publiés sur `ack` en mode MQTT et imprimés
sur le moniteur série en simulation.

## Simulation CLI et scénario

Le scénario `scenario.yaml` est fourni pour une exécution Wokwi CLI après compilation
du firmware ESP32. La CLI a besoin d’une autorisation CI locale et d’un chemin vers
le fichier ELF produit par Arduino CLI/PlatformIO. Configurer cette autorisation
dans l’environnement local, jamais dans le dépôt ou dans le chat.

```bash
wokwi-cli /chemin/vers/le/projet \
  --elf /chemin/vers/firmware.elf \
  --diagram-file diagram.json \
  --scenario scenario.yaml \
  --timeout 45000
```

Le linter peut signaler des avis `unsupported-part` pour certains types du registre.
Ces avis sont distincts des erreurs de pins ou de JSON ; l’import dans l’éditeur
et la simulation restent les validations finales.

## Mode HiveMQ Cloud réel

1. Copier `secrets.h.example` vers `secrets.h` **dans votre copie locale**, hors du
   dépôt, et renseigner les macros avec vos propres valeurs.
2. Passer `REAL_MQTT=1`, fournir le certificat CA du broker et conserver
   `MQTT_TLS_INSECURE=0` pour un usage réel.
3. Vérifier le port MQTTS affiché par votre cluster HiveMQ Cloud avant de choisir
   `MQTT_PORT`.
4. Ne jamais coller le mot de passe ou la clé dans le chat, `diagram.json`,
   `sketch.ino`, ce README ou le dépôt.

Le firmware utilise TLS, une Last Will en QoS 1, une reconnexion et un abonnement
à `iot/groupe07/commands` demandé en QoS 1. PubSubClient 2.8 publie les messages du
firmware en QoS 0 ; le proxy du dashboard publie les commandes en QoS 1. Le
dashboard utilise séparément `.env.example` à la racine du projet et un proxy Node
local ; le navigateur ne reçoit aucun secret.

## État des validations

- Le JSON du diagramme et le linter Wokwi sont validés ; le schéma contient 39
  composants et 100 connexions.
- Le firmware compile avec Arduino CLI / ESP32 core 4.0.0 en mode simulation et en
  mode MQTT avec des identifiants de compilation fictifs hors du dépôt. Les
  avertissements restants viennent des bibliothèques tierces. Tailles relevées :
  simulation **684 143 octets** de programme (52 %) et **36 420 octets** de variables
  globales (11 %) ; MQTT **1 145 687 octets** (87 %) et **53 900 octets** (16 %).
- Le dashboard passe le typecheck, le build de production (`dist/index.html`,
  1 644,62 kB / 583,30 kB gzip) et des smoke tests DOM
  desktop/mobile (canvas, 21 pins, quatre onglets, aucune erreur JavaScript). Le
  proxy local est limité à `127.0.0.1` par défaut et refuse la connexion sans
  variables HiveMQ. Il a été arrêté après ce test pour ne pas laisser un endpoint
  non authentifié exposé par le forwarding du preview ; le relancer avec
  `npm run mqtt-proxy` dans un environnement local de confiance.
- La simulation Wokwi CLI n’a pas été exécutée sans autorisation CI locale
  (`WOKWI_CLI_TOKEN` absent). Le scénario YAML est valide mais non exécuté.
- Aucune connexion HiveMQ réelle n’a été effectuée : aucun identifiant réel n’a été
  fourni, inventé ou stocké.
- Les potentiomètres utilisent un contrôle Wokwi normalisé 0–1023 et un ADC ESP32
  12 bits 0–4095 ; le firmware demande explicitement cette résolution. Le MQ-2
  utilise `DOUT` en simulation, avec une protection de niveau à prévoir pour du
  matériel physique.
- La base persistante, l’API HTTPS authentifiée et les modèles ML entraînés restent
  des livrables cloud à réaliser ; les valeurs `local-rules-v1` ne sont pas un
  modèle scikit-learn entraîné.
