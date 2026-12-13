---
id: estados-recurrentes-y-transitorios
titulo: Estados recurrentes y transitorios
titulo_en: Recurrent and transient states
alias:
  - estado persistente
  - estado transitorio
  - probabilidad de regreso
modulo: 10
submodulo: '10.3'
orden: 9
nivel: intermedio
prerrequisitos:
  - clases-de-comunicacion
  - recurrencia-y-transitoriedad
etiquetas:
  - cadenas de Markov
  - recurrencia
  - número de visitas
  - clasificación de estados
resumen: >
  Un estado es recurrente si la cadena regresa a él con probabilidad 1, y entonces lo visita
  infinitas veces; es transitorio si puede no regresar, y entonces lo visita un número finito de veces.
formula: 'f_i = P(\tau_i^+ < \infty \mid X_0 = i); \qquad \mathbb{E}[V_i \mid X_0 = i] = \frac{1}{1 - f_i} = \sum_{n \ge 0} p_{ii}^{(n)}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: recurrencia
    estados:
      - Diagnóstico
      - Tratamiento
      - Remisión
      - Control
    matriz:
      - [0.5, 0.5, 0, 0]
      - [0.2, 0.3, 0.5, 0]
      - [0, 0, 0.4, 0.6]
      - [0, 0, 0.7, 0.3]
    inicial: 0
    pasos: 400
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Un modelo clínico sigue a pacientes por cuatro estados: diagnóstico, tratamiento, remisión y control periódico. Un paciente puede ir y venir entre diagnóstico y tratamiento por un tiempo, pero una vez que llega a remisión solo alterna entre remisión y control. Visto a largo plazo, los dos primeros estados son una etapa que se deja atrás y los dos últimos son el destino permanente.

Esta diferencia es la que separa los estados transitorios de los recurrentes. Un estado recurrente es uno al que la cadena siempre regresa: si hoy un paciente está en control, con certeza volverá a estar en control, una y otra vez, para siempre. Un estado transitorio es uno al que puede no regresar: quien hoy está en diagnóstico tiene cierta probabilidad de volver, pero también la de no regresar nunca.

Las consecuencias son drásticas. Cada regreso a un estado transitorio es una nueva oportunidad de escapar, como un juego que se repite hasta que se pierde, de modo que el número de visitas es finito y tiene distribución geométrica. Un estado recurrente, en cambio, se visita infinitas veces.

## Definición

:::definicion[Recurrencia y transitoriedad]
Sea $\tau_i^+ = \min\{n \ge 1 : X_n = i\}$ el tiempo de regreso a $i$ y $f_i = P(\tau_i^+ < \infty \mid X_0 = i)$ la probabilidad de regresar. El estado $i$ es **recurrente** si $f_i = 1$ y **transitorio** si $f_i < 1$.
:::

Sea $V_i = \sum_{n \ge 0} \mathbf{1}\{X_n = i\}$ el número de visitas a $i$. Partiendo de $i$, cada regreso ocurre con probabilidad $f_i$ independiente de los anteriores (propiedad de Markov fuerte), así que
$$
P(V_i = k \mid X_0 = i) = f_i^{\,k-1}(1 - f_i), \qquad \mathbb{E}[V_i \mid X_0 = i] = \frac{1}{1 - f_i} = \sum_{n \ge 0} p_{ii}^{(n)}.
$$
Por lo tanto, $i$ es recurrente si y solo si $\sum_n p_{ii}^{(n)} = \infty$.

:::nota[Qué significa cada símbolo]
- $\tau_i^+$: primer instante $n \ge 1$ en que la cadena vuelve a $i$.
- $f_i$: probabilidad de regresar alguna vez a $i$ partiendo de $i$.
- $X_n$: estado en el instante $n$.
- $V_i$: número total de visitas a $i$, contando el instante 0.
- $\mathbf{1}\{X_n = i\}$: vale 1 si la cadena está en $i$ en el instante $n$.
- $k$: número de visitas.
- $p_{ii}^{(n)}$: probabilidad de estar en $i$ en el paso $n$ partiendo de $i$.
:::

## Cómo usar la visualización

Una trayectoria larga recorre el diagrama y la gráfica de la derecha acumula las visitas a cada estado: las curvas de los estados recurrentes crecen sin parar y las de los transitorios se aplanan. Debajo, muchas corridas independientes estiman el número promedio de visitas a cada estado transitorio, comparado con el valor exacto $1/(1 - f_i)$. La fórmula de arriba muestra $f_i$ y la esperanza de visitas del estado inicial.

El selector cambia el estado inicial.

Experimentos sugeridos:

- Observa que las visitas a Diagnóstico y Tratamiento dejan de crecer en cuanto la trayectoria entra a Remisión.
- Cambia el estado inicial a Tratamiento y verifica que el número esperado de visitas a Tratamiento es 2.

## Ejemplo

Con la matriz clínica de la visualización (Diagnóstico, Tratamiento, Remisión, Control):

1. Desde Tratamiento, la probabilidad $h$ de volver a Diagnóstico antes de pasar a Remisión cumple $h = 0.2 + 0.3h$, de donde $h = 0.2/0.7 = 0.286$.
2. Desde Diagnóstico se regresa en un paso con probabilidad 0.5, o se pasa a Tratamiento y desde ahí se vuelve con probabilidad 0.286: $f_D = 0.5 + 0.5 \cdot 0.286 = 0.643$.
3. Como $f_D < 1$, Diagnóstico es transitorio. El número esperado de visitas es $1/(1 - 0.643) = 2.8$.
4. Para Tratamiento: desde ahí se queda con 0.3, o va a Diagnóstico (0.2) y desde Diagnóstico siempre acaba regresando a Tratamiento. Así $f_T = 0.3 + 0.2 = 0.5$ y $\mathbb{E}[V_T] = 2$.
5. Remisión y Control forman una clase cerrada finita, así que son recurrentes: $f = 1$ y se visitan infinitas veces.

:::figura[El ejemplo clínico: las visitas a Diagnóstico y Tratamiento se detienen y las de Remisión y Control crecen sin límite; el promedio de visitas a Diagnóstico se acerca a 2.8.]{componente="MarkovAnalysis"}
```yaml
modo: recurrencia
estados:
  - Diagnóstico
  - Tratamiento
  - Remisión
  - Control
matriz:
  - [0.5, 0.5, 0, 0]
  - [0.2, 0.3, 0.5, 0]
  - [0, 0, 0.4, 0.6]
  - [0, 0, 0.7, 0.3]
inicial: 0
pasos: 300
```
:::

## Propiedades

- **Propiedad de clase.** Si $i$ es recurrente e $i \leftrightarrow j$, entonces $j$ es recurrente.
- **Clases cerradas finitas.** En una cadena finita, una clase es recurrente si y solo si es cerrada.
- **Al menos un recurrente.** Toda cadena finita tiene algún estado recurrente.
- **Visitas geométricas.** El número de visitas a un estado transitorio tiene distribución geométrica con parámetro $1 - f_i$.
- **Espacios infinitos.** Una clase cerrada infinita puede ser transitoria, como la caminata en tres dimensiones.

:::figura[Propiedad de las clases cerradas: en un modelo de deudores con estados Al corriente, Atraso y Cobranza, y Liquidado absorbente, solo Liquidado es recurrente.]{componente="MarkovAnalysis"}
```yaml
modo: recurrencia
estados:
  - Al corriente
  - Atraso
  - Cobranza
  - Liquidado
matriz:
  - [0.85, 0.1, 0, 0.05]
  - [0.5, 0.3, 0.2, 0]
  - [0.1, 0.2, 0.5, 0.2]
  - [0, 0, 0, 1]
inicial: 0
pasos: 400
```
:::

## Errores comunes

- **Pensar que un estado transitorio casi no se visita.** Puede visitarse muchas veces si $f_i$ es cercano a 1; lo transitorio es que el número de visitas es finito.
- **Decidir con una trayectoria corta.** Un estado transitorio puede visitarse durante mucho tiempo antes de abandonarse.
- **Creer que recurrente implica regresar pronto.** La recurrencia solo garantiza el regreso; el tiempo de espera puede ser muy largo.

:::figura[Error común: transitorio no significa poco visitado. Con un 0.95 de permanencia en Atraso, el estado transitorio se visita muchas veces antes de abandonarse.]{componente="MarkovAnalysis"}
```yaml
modo: recurrencia
estados:
  - Al corriente
  - Atraso
  - Liquidado
matriz:
  - [0.6, 0.4, 0]
  - [0.03, 0.95, 0.02]
  - [0, 0, 1]
inicial: 0
pasos: 800
```
:::

## Conexiones

Generaliza a cualquier cadena la noción de [[recurrencia-y-transitoriedad]] de las caminatas, y se organiza por [[clases-de-comunicacion]]. Las visitas a un estado transitorio siguen una [[distribucion-geometrica]], y el criterio de la serie es un caso de los [[lemas-de-borel-cantelli]]. El regreso se estudia con [[tiempos-de-paro]].

## Formulario

:::formula[Probabilidad de regreso]
$$
f_i = P(\tau_i^+ < \infty \mid X_0 = i)
$$

- $f_i$: probabilidad de volver alguna vez a $i$.
- $\tau_i^+$: primer regreso a $i$.
- $X_0$: estado inicial.
:::

:::formula[Número de visitas]
$$
P(V_i = k \mid X_0 = i) = f_i^{\,k-1}(1 - f_i)
$$

- $V_i$: número de visitas a $i$, contando el instante 0.
- $k$: número de visitas, $k \ge 1$.
- $f_i$: probabilidad de regreso.
:::

:::formula[Visitas esperadas]
$$
\mathbb{E}[V_i \mid X_0 = i] = \frac{1}{1 - f_i} = \sum_{n \ge 0} p_{ii}^{(n)}
$$

- $\mathbb{E}$: esperanza.
- $V_i$: número de visitas a $i$.
- $f_i$: probabilidad de regreso.
- $p_{ii}^{(n)}$: probabilidad de estar en $i$ en el paso $n$ partiendo de $i$.
:::

:::formula[Criterio de recurrencia]
$$
i \text{ recurrente} \iff \sum_{n \ge 0} p_{ii}^{(n)} = \infty
$$

- $p_{ii}^{(n)}$: probabilidad de regreso en $n$ pasos.
- $n$: número de pasos.
:::
