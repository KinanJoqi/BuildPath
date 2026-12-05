# Kapazitätsplanung für eine Release-Pipeline

```bash
node capacity.mjs examples/release.json examples/pools.json
node capacity.mjs examples/release.json examples/pools.json --html > runner-plan.html
node --test tests/*.test.mjs
```

Jeder Job belegt genau einen Platz in seinem zugewiesenen Pool bis zum Abschluss. Ein früher bereiter Job darf auf einen freien Runner warten. Der Bericht weist diese Wartezeit getrennt von der Dauer seiner Abhängigkeiten aus. Zum Experimentieren kann man dem Linux-Pool einen zweiten Platz geben und die Pläne vergleichen.

Der Simulator arbeitet ereignisgesteuert. Alle zum selben Zeitpunkt fertigen Jobs geben zunächst ihre Plätze frei. Pro Pool wird dann die längste noch ausstehende Abhängigkeitskette priorisiert. Bei Gleichstand entscheidet die Job-ID. Warteschlangen und Abschlussereignisse liegen in binären Heaps. Das Verfahren springt direkt zum nächsten Abschluss und kann auch lange Leerlaufintervalle ohne sekundenweise Schleife verarbeiten.

Die Untergrenze ist das Maximum aus dem unbegrenzten kritischen Pfad und der aufgerundeten Arbeitslast jedes Pools geteilt durch seine Kapazität. Ein größerer realisierter Wert kann durch Abhängigkeiten oder die Reihenfolge der Heuristik entstehen. Das Ergebnis ist ein zulässiger Plan. Die Suche nach einem global optimalen Ablauf gehört nicht zum Modell.
