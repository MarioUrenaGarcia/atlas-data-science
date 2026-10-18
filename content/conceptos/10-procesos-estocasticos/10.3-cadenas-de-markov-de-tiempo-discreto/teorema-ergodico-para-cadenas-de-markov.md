---
id: teorema-ergodico-para-cadenas-de-markov
titulo: Teorema ergódico para cadenas de Markov
titulo_en: Ergodic theorem for Markov chains
alias:
  - ley de los grandes números para cadenas de Markov
  - promedios temporales
modulo: 10
submodulo: '10.3'
orden: 16
nivel: intermedio
prerrequisitos:
  - distribucion-estacionaria
  - ley-fuerte-de-los-grandes-numeros
etiquetas:
  - cadenas de Markov
  - promedios temporales
  - ergodicidad
  - largo plazo
resumen: >
  En una cadena irreducible y recurrente positiva, el promedio a lo largo del tiempo de f(Xₙ) converge
  casi seguramente a la esperanza de f bajo la distribución estacionaria, sin importar el estado inicial.
formula: '\frac{1}{n}\sum_{k=0}^{n-1} f(X_k) \xrightarrow{\text{c.s.}} \sum_{i \in S} \pi_i f(i)'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: ergodico
    estados:
      - Aeropuerto
      - Centro
      - Periferia
    matriz:
      - [0.1, 0.6, 0.3]
      - [0.2, 0.5, 0.3]
      - [0.1, 0.5, 0.4]
    valores: [350, 120, 80]
    magnitud: tarifa por viaje
    trayectorias: 3
    pasos: 5000
referencias:
  - clave: norris
  - clave: durrett
publicado: true
---

## Intuición

Un taxista trabaja en tres zonas de una ciudad. El destino de cada viaje depende de la zona donde sube el pasajero, y la tarifa depende de la zona del viaje: un viaje desde el aeropuerto vale 350 pesos, uno en el centro 120 y uno en la periferia 80. ¿Cuánto gana en promedio por viaje a lo largo de muchos meses?

Hay dos formas de pensar el promedio. Una es seguir a este taxista durante miles de viajes y promediar lo que cobra. Otra es imaginar muchos taxistas en equilibrio y promediar la tarifa con las probabilidades de largo plazo de cada zona. El teorema ergódico dice que ambas coinciden: el promedio en el tiempo de una sola trayectoria converge al promedio sobre la distribución estacionaria.

No es obvio, porque los viajes consecutivos no son independientes: el siguiente depende de dónde terminó el anterior. Aun así, la cadena "olvida" su punto de partida y cada visita a una zona arranca un ciclo nuevo e independiente. Esa estructura de ciclos permite aplicar la ley de los grandes números como si los viajes fueran independientes.

## Definición

:::teorema[Teorema ergódico]
Sea $\{X_n\}$ una cadena irreducible y recurrente positiva con distribución estacionaria $\boldsymbol{\pi}$, y sea $f : S \to \mathbb{R}$ con $\sum_i \pi_i |f(i)| < \infty$. Para cualquier distribución inicial,
$$
\frac{1}{n}\sum_{k=0}^{n-1} f(X_k) \xrightarrow{\text{c.s.}} \sum_{i \in S} \pi_i f(i) = \mathbb{E}_{\boldsymbol{\pi}}[f].
$$
En particular, con $f = \mathbf{1}\{\cdot = j\}$, la fracción del tiempo en $j$ converge a $\pi_j$.
:::

El teorema no requiere aperiodicidad: los promedios temporales convergen aunque la distribución de $X_n$ oscile.

:::nota[Qué significa cada símbolo]
- $X_k$: estado en el instante $k$.
- $n$: número de pasos promediados.
- $f$: función de los estados, como una tarifa o un costo.
- $f(i)$: valor de la función en el estado $i$.
- $\boldsymbol{\pi}$, $\pi_i$: distribución estacionaria.
- $S$: espacio de estados.
- $\xrightarrow{\text{c.s.}}$: converge casi seguramente.
- $\mathbb{E}_{\boldsymbol{\pi}}[f]$: esperanza de $f$ bajo $\boldsymbol{\pi}$.
- $\mathbf{1}\{\cdot = j\}$: función que vale 1 en el estado $j$ y 0 en los demás.
:::

## Cómo usar la visualización

Varias trayectorias que empiezan en estados distintos recorren la cadena al mismo tiempo. La gráfica superior, con eje logarítmico, muestra el promedio acumulado de la tarifa en cada una, junto con la línea punteada de la esperanza bajo $\boldsymbol{\pi}$. Abajo, el diagrama sigue la primera trayectoria y las barras comparan la fracción de tiempo en cada zona con $\boldsymbol{\pi}$. La fórmula de arriba evalúa el promedio y la esperanza con los números actuales.

Experimentos sugeridos:

- Observa que los tres promedios empiezan muy distintos, porque sus primeros viajes son de zonas diferentes, y se juntan alrededor de 141.5 pesos.
- Observa que las barras de la fracción de tiempo se acercan a 0.15, 0.52 y 0.33.

## Ejemplo

Con la matriz de viajes del taxista (Aeropuerto, Centro, Periferia) y las tarifas $f = (350, 120, 80)$:

1. Resolviendo $\boldsymbol{\pi}\mathbf{P} = \boldsymbol{\pi}$ se obtiene $\boldsymbol{\pi} = (5/33,\ 17/33,\ 11/33) = (0.152,\ 0.515,\ 0.333)$.
2. La tarifa promedio a largo plazo es $\sum_i \pi_i f(i) = \tfrac{5}{33} \cdot 350 + \tfrac{17}{33} \cdot 120 + \tfrac{11}{33} \cdot 80 = 53.0 + 61.8 + 26.7 = 141.5$ pesos.
3. Con 25 viajes al día, el ingreso diario promedio a largo plazo es $25 \cdot 141.5 = 3538$ pesos.
4. El resultado no depende de la zona donde el taxista empieza su jornada: solo afecta los primeros viajes.

:::figura[El ejemplo del taxista: tres trayectorias que empiezan en zonas distintas promedian alrededor de 141.5 pesos por viaje.]{componente="MarkovAnalysis"}
```yaml
modo: ergodico
estados:
  - Aeropuerto
  - Centro
  - Periferia
matriz:
  - [0.1, 0.6, 0.3]
  - [0.2, 0.5, 0.3]
  - [0.1, 0.5, 0.4]
valores: [350, 120, 80]
magnitud: tarifa por viaje
trayectorias: 3
pasos: 8000
```
:::

## Propiedades

- **Fracción de tiempo.** La proporción de visitas a $j$ converge a $\pi_j = 1/m_j$.
- **Sin aperiodicidad.** Los promedios temporales convergen incluso en cadenas periódicas.
- **Independencia del inicio.** El límite es el mismo para cualquier estado inicial.
- **Teorema central del límite.** Bajo condiciones adicionales, $\sqrt{n}\,\big(\tfrac1n\sum f(X_k) - \mathbb{E}_{\boldsymbol{\pi}}[f]\big)$ es aproximadamente normal, con una varianza que incluye las autocorrelaciones.
- **Base del muestreo por cadenas de Markov.** Para estimar una esperanza bajo una distribución difícil se construye una cadena con esa distribución estacionaria y se promedia a lo largo de la trayectoria.

:::figura[Propiedad sin aperiodicidad: en un ciclo de tres turnos con costos 10, 20 y 60, la cadena es periódica pero el promedio temporal converge a 30.]{componente="MarkovAnalysis"}
```yaml
modo: ergodico
estados:
  - Mañana
  - Tarde
  - Noche
matriz:
  - [0, 1, 0]
  - [0, 0, 1]
  - [1, 0, 0]
valores: [10, 20, 60]
magnitud: costo por turno
trayectorias: 2
pasos: 600
```
:::

## Errores comunes

- **Creer que se necesitan datos independientes.** Los promedios de una cadena convergen aunque los valores consecutivos estén correlacionados; lo que cambia es la velocidad.
- **Confiar en promedios cortos.** Con alta correlación entre pasos, el promedio tarda en acercarse al límite. El efecto del estado inicial se borra pronto, pero la autocorrelación hace que muchos pasos equivalgan a pocas observaciones independientes, y el promedio fluctúa mucho más que con datos independientes.
- **Aplicarlo a cadenas reducibles.** Si hay varias clases cerradas, el límite depende de en cuál termina la trayectoria.

:::figura[Error común: promedios cortos con mucha persistencia. En un modelo de demanda de energía con estados que duran mucho, incluso tras 3000 horas dos de las tres trayectorias se alejan del límite 261.5 en decenas de megawatts, y solo una queda a unos pocos. El inicio ya solo pesa 1 o 2 megawatts; la dispersión viene de la autocorrelación.]{componente="MarkovAnalysis"}
```yaml
modo: ergodico
estados:
  - Baja
  - Media
  - Alta
matriz:
  - [0.97, 0.03, 0]
  - [0.02, 0.96, 0.02]
  - [0, 0.04, 0.96]
valores: [100, 250, 500]
magnitud: demanda en megawatts
trayectorias: 3
pasos: 3000
```
:::

## Conexiones

Extiende la [[ley-fuerte-de-los-grandes-numeros]] a sucesiones dependientes generadas por una cadena con [[distribucion-estacionaria]]. Es una afirmación de [[convergencia-casi-segura]], y el límite es una [[esperanza-matematica]] bajo $\boldsymbol{\pi}$. La [[recurrencia-positiva-y-nula]] es la condición que garantiza que el límite sea finito y positivo.

## Formulario

:::formula[Teorema ergódico]
$$
\frac{1}{n}\sum_{k=0}^{n-1} f(X_k) \xrightarrow{\text{c.s.}} \sum_{i \in S} \pi_i f(i)
$$

- $f$: función de los estados.
- $X_k$: estado en el instante $k$.
- $n$: número de pasos.
- $\pi_i$: probabilidad estacionaria de $i$.
- $S$: espacio de estados.
- $\xrightarrow{\text{c.s.}}$: convergencia casi segura.
:::

:::formula[Fracción de tiempo]
$$
\frac{1}{n}\sum_{k=0}^{n-1} \mathbf{1}\{X_k = j\} \xrightarrow{\text{c.s.}} \pi_j = \frac{1}{m_j}
$$

- $\mathbf{1}\{X_k = j\}$: vale 1 si la cadena está en $j$ en el paso $k$.
- $\pi_j$: probabilidad estacionaria de $j$.
- $m_j$: tiempo medio de regreso a $j$.
:::

:::formula[Esperanza estacionaria]
$$
\mathbb{E}_{\boldsymbol{\pi}}[f] = \boldsymbol{\pi}\mathbf{f}
$$

- $\boldsymbol{\pi}$: distribución estacionaria, vector fila.
- $\mathbf{f}$: vector columna con los valores $f(i)$.
:::
