<img src="blueprint.svg" alt="Blueprint of an app in five layers: interface, state, domain, data and native" width="100%">

## How I design an offline-first app

[Al-Maarad](https://mohamedeaswy.com/projects/almaarad), the Cairo International Book Fair app, had to work in crowded halls with weak signal. This is the idea behind it:

```mermaid
flowchart LR
    UI[App screens] --> State[State layer]
    State --> Repo[Repository]
    Repo -->|reads first| Local[(Local storage)]
    Repo -->|saves changes| Queue[Sync queue]
    Queue -->|when online| Rules{Conflict rules}
    Rules --> Cloud[(Backend)]
    Cloud -->|fresh data| Local
```

[Read the write-up](https://mohamedeaswy.com/blog/offline-first-book-fair)

## Design decisions in my apps

| App | Constraint | Decision |
| --- | --- | --- |
| [Al-Maarad](https://mohamedeaswy.com/projects/almaarad) | Weak signal | Local storage first, then a sync queue |
| [Private Mind](https://mohamedeaswy.com/projects/private-mind) | Notes must stay private | SQLCipher, and AI that runs on the phone with llama.cpp |
| [telephony_kit](https://github.com/mohamadElEaswy/telephony_kit) | Full dialer control from Dart | JNI bindings instead of method channels |
| [Taifk](https://mohamedeaswy.com/projects/taifk) | Clients and salons need different tools | Two apps for one marketplace |

## Activity

<picture><source media="(prefers-color-scheme: dark)" srcset="activity-dark.svg"><img src="activity-light.svg" alt="3,208 GitHub contributions in the last year, 294 active days, longest streak 26 days" width="100%"></picture>

## Technologies

| Area | What I use |
| --- | --- |
| **Languages** | Dart, Kotlin, Python, GDScript |
| **Mobile** | Flutter, Android, iOS, Jetpack Compose, Kotlin Multiplatform, Compose Multiplatform |
| **Architecture** | Clean Architecture, SOLID, BLoC, Riverpod, Provider, offline-first sync |
| **Native** | Platform channels, JNI, jnigen |
| **Backend** | Firebase, Supabase, FastAPI, REST APIs |
| **Data and AI** | SQLite, SQLCipher, llama.cpp, Google ML Kit |
| **Payments** | Apple Pay, STC Pay, HyperPay, PayTabs, Moyasar |
| **Release** | GitHub Actions, Codemagic, Crashlytics, Sentry, Mixpanel, both stores |
| **Tools** | Android Studio, Xcode, Figma, Photoshop, Postman, Git, Bitbucket |
| **Games** | Godot, flutter_scene, Flutter GPU, AdMob |

[Website](https://mohamedeaswy.com/) · [LinkedIn](https://linkedin.com/in/muhamad-easwy-4a275818a/) · [X](https://twitter.com/mel3easwy) · [Stack Overflow](https://stackoverflow.com/users/13537720/mohamad-easwy) · [Instagram](https://instagram.com/el3easwy)
