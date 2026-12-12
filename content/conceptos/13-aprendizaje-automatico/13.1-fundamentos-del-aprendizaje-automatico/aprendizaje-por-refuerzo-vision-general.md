---
id: aprendizaje-por-refuerzo-vision-general
titulo: Aprendizaje por refuerzo (visión general)
titulo_en: Reinforcement learning (overview)
alias:
  - aprendizaje por recompensas
  - RL
modulo: 13
submodulo: '13.1'
orden: 6
nivel: basico
prerrequisitos:
  - que-es-aprender-a-partir-de-datos
relaciones:
  - tipo: contrasta
    id: aprendizaje-supervisado
etiquetas:
  - agente
  - recompensa
  - política
  - descuento
  - exploración
resumen: >
  Aprendizaje en el que un agente actúa en un entorno y recibe recompensas. Nadie le dice la acción
  correcta: aprende por ensayo y error qué acciones maximizan la recompensa acumulada a largo plazo.
formula: 'G_t = \sum_{k=0}^{\infty} \gamma^{k} r_{t+k+1}, \qquad Q(s, a) \leftarrow Q(s, a) + \alpha\big(r + \gamma \max_{a''} Q(s'', a'') - Q(s, a)\big)'
visualizacion:
  componente: LearningParadigms
  parametros:
    modo: refuerzo
    valores:
      gamma: 0.9
      epsilon: 0.2
      alfa: 0.5
    casos:
      - nombre: 'Robot de almacén con poca exploración'
        descripcion: 'Con γ = 0.9 el premio lejano vale 0.729 y el cercano 0.45, pero con ε = 0.2 el robot suele quedarse con el cercano: llegar al lejano exige cuatro pasos seguidos hacia la derecha.'
        valores: {gamma: 0.9, epsilon: 0.2, alfa: 0.5}
      - nombre: 'Robot que explora'
        descripcion: 'Con ε = 0.5 el robot llega al extremo lejano con frecuencia; con suficientes episodios de práctica, como los 500 de la figura del Ejemplo, aprende a preferirlo.'
        valores: {gamma: 0.95, epsilon: 0.5, alfa: 0.5}
      - nombre: 'Robot impaciente'
        descripcion: 'Con γ = 0.5 el premio lejano vale 0.125 y el cercano 0.25: lo óptimo es conformarse con el premio pequeño.'
        valores: {gamma: 0.5, epsilon: 0.2, alfa: 0.5}
      - nombre: 'Sin exploración'
        descripcion: 'Con ε = 0 el agente repite lo primero que le dio recompensa y casi nunca descubre el premio mayor.'
        valores: {gamma: 0.9, epsilon: 0, alfa: 0.5}
referencias:
  - clave: sutton-barto
  - clave: murphy
publicado: true
---

## Intuición

Un robot de almacén está en un pasillo y debe llevar un paquete a una de dos estaciones. La estación cercana paga poco por la entrega y la lejana paga el doble, pero cada paso extra retrasa el cobro. Nadie le dice al robot hacia dónde moverse: solo recibe un pago cuando llega a una estación. El aprendizaje por refuerzo estudia cómo, a partir de esas recompensas, el agente descubre qué hacer en cada situación.

Tres rasgos lo separan de los otros paradigmas. No hay respuestas correctas, solo recompensas que llegan después de actuar. Las decisiones tienen consecuencias que se acumulan: un paso que no paga nada puede ser el que acerca al premio grande. Y el agente controla qué datos ve, así que debe equilibrar explorar acciones nuevas con aprovechar las que ya conoce.

Una forma clásica de aprender es estimar, para cada situación y acción, cuánta recompensa futura se puede esperar. Con cada experiencia, esa estimación se corrige un poco hacia lo que realmente pasó: la recompensa obtenida más el valor de la situación a la que se llegó.

## Definición

:::definicion[Problema de refuerzo]
Un agente observa un estado $s_t$, elige una acción $a_t$, recibe una recompensa $r_{t+1}$ y pasa a un estado $s_{t+1}$, según reglas del entorno que desconoce. Una **política** $\pi$ dice qué acción tomar en cada estado. El objetivo es encontrar la política que maximiza la recompensa acumulada descontada esperada
$$
G_t = \sum_{k=0}^{\infty} \gamma^{k} r_{t+k+1}, \qquad 0 \le \gamma < 1.
$$
:::

:::definicion[Q-learning]
El valor de acción $Q(s, a)$ estima la recompensa acumulada que se obtiene al tomar $a$ en $s$ y actuar bien después. Tras cada transición $(s, a, r, s')$ se actualiza
$$
Q(s, a) \leftarrow Q(s, a) + \alpha\big(r + \gamma \max_{a'} Q(s', a') - Q(s, a)\big).
$$
Con política $\varepsilon$-codiciosa, el agente elige al azar con probabilidad $\varepsilon$ y, si no, la acción de mayor $Q$.
:::

:::nota[Qué representa cada elemento]
- Estado $s$ = la casilla del pasillo donde está el robot.
- Acción $a$ = moverse a la izquierda o a la derecha.
- Recompensa $r$ = el pago al llegar a una estación: 0.5 en la cercana y 1 en la lejana.
- $Q(s, a)$ = lo que el robot cree que ganará si se mueve en esa dirección desde esa casilla.
:::

:::nota[Qué hace cada parámetro]
- **$\gamma$, factor de descuento:** cuánto vale una recompensa futura frente a una inmediata. Si aumenta, el agente se vuelve paciente y prefiere premios lejanos mayores.
- **$\varepsilon$, probabilidad de explorar:** cada cuánto prueba una acción al azar. Si aumenta, descubre más pero desperdicia más pasos; con $\varepsilon = 0$ puede atorarse en la primera opción que pagó.
- **$\alpha$, tasa de aprendizaje:** cuánto corrige cada experiencia. Si aumenta, aprende más rápido pero sus estimaciones oscilan más.
:::

:::nota[Qué significa cada símbolo]
- $s_t$, $a_t$, $r_{t+1}$: estado, acción y recompensa en el tiempo $t$; $s'$: estado siguiente; $a'$: acción posible en $s'$.
- $\pi$: política; $G_t$: retorno descontado; $\gamma$: factor de descuento.
- $Q(s, a)$: valor de acción; $\alpha$: tasa de aprendizaje; $\varepsilon$: probabilidad de explorar.
:::

## Cómo usar la visualización

El pasillo tiene siete casillas; el robot, el círculo negro, empieza en la tercera. La estación de la izquierda paga 0.5 y la de la derecha 1. Cada paso de la reproducción es un movimiento. Bajo cada casilla, las dos barras son $Q(s, \text{izquierda})$ y $Q(s, \text{derecha})$, y el signo indica la acción preferida. La fórmula muestra la última actualización con sus números. Abajo, una barra por episodio indica qué premio obtuvo.

Reproduce a velocidad alta y observa que, con $\varepsilon = 0.2$, crecen sobre todo las barras del camino que el robot recorre primero, casi siempre hacia el premio cercano. Baja $\gamma$ a 0.5 y comprueba que el robot aprende a ir a la izquierda. Pon $\varepsilon = 0$ y observa si llega a descubrir el premio mayor.

## Ejemplo

En el pasillo, el robot parte de la casilla 2. La estación cercana, casilla 0, está a dos pasos y paga 0.5; la lejana, casilla 6, a cuatro pasos y paga 1. La recompensa se cobra en el paso que entra a la estación.

1. Valor de ir a la izquierda: la recompensa llega en el segundo paso, así que vale $\gamma \cdot 0.5$.
2. Valor de ir a la derecha: llega en el cuarto paso, así que vale $\gamma^{3} \cdot 1$.
3. Con $\gamma = 0.9$: izquierda $0.45$ y derecha $0.729$; conviene la derecha.
4. Con $\gamma = 0.5$: izquierda $0.25$ y derecha $0.125$; conviene la izquierda. Ambas valen lo mismo cuando $0.5\gamma = \gamma^{3}$, es decir, $\gamma = \sqrt{0.5} \approx 0.707$.
5. Una actualización de Q-learning: con $Q(1, \text{izq}) = 0$, $\alpha = 0.5$ y el robot entrando a la estación cercana, $Q(1, \text{izq}) \leftarrow 0 + 0.5\,(0.5 + 0 - 0) = 0.25$; el valor del estado final es cero porque el episodio termina.

:::figura[Robot paciente que explora: con γ = 0.95, ε = 0.5 y 500 episodios de práctica, la política en la casilla inicial apunta a la derecha y la mayoría de los episodios recientes termina en el premio de 1.]{componente="LearningParadigms"}
```yaml
modo: refuerzo
valores:
  gamma: 0.95
  epsilon: 0.5
  alfa: 0.5
  episodios: 500
```
:::

## Propiedades

- **Recompensa diferida:** una acción puede ser buena aunque no pague nada de inmediato; el valor la acredita a través de los estados siguientes.
- **Exploración y explotación:** sin explorar, el agente no aprende sobre acciones que nunca probó.
- **Convergencia de Q-learning:** en problemas finitos, si todas las acciones se prueban infinitas veces y $\alpha$ decrece de forma adecuada, $Q$ converge a los valores óptimos.
- **El descuento cambia la política óptima:** el mismo entorno tiene políticas óptimas distintas según $\gamma$.
- **Datos dependientes:** el agente genera sus propios datos, que dependen de su política, y no son independientes entre sí.

:::figura[Descuento fuerte: con γ = 0.5 el premio de 1 a cuatro pasos vale menos que el de 0.5 a dos pasos, y, tras 150 episodios, la política aprendida en la casilla inicial apunta a la izquierda.]{componente="LearningParadigms"}
```yaml
modo: refuerzo
valores:
  gamma: 0.5
  epsilon: 0.2
  alfa: 0.5
  episodios: 150
```
:::

## Errores comunes

- **Confundir recompensa con valor.** La recompensa es lo que se cobra en un paso; el valor es lo que se espera cobrar en adelante.
- **Tratarlo como aprendizaje supervisado.** No hay una acción correcta que imitar; solo una señal de qué tan bien salió.
- **No explorar.** Un agente que siempre elige la mejor acción conocida puede quedarse con una opción mediocre.
- **Diseñar mal la recompensa.** El agente maximiza exactamente lo que se le paga, aunque no sea lo que se quería.

:::figura[Sin exploración: tras 60 episodios con ε = 0, el robot repite el primer camino que le pagó y casi nunca descubre la estación lejana.]{componente="LearningParadigms"}
```yaml
modo: refuerzo
valores:
  gamma: 0.9
  epsilon: 0
  alfa: 0.5
  episodios: 60
```
:::

## Conexiones

Es una de las formas de [[que-es-aprender-a-partir-de-datos|aprender a partir de datos]] y se contrasta con el [[aprendizaje-supervisado]], porque no recibe respuestas correctas. La recompensa acumulada es una [[esperanza-matematica]] sobre trayectorias aleatorias. Los valores de acción cumplen una ecuación recursiva parecida a las de las cadenas de Markov, que se estudian con más detalle en el módulo de procesos estocásticos.

## Formulario

:::formula[Retorno descontado]
$$
G_t = \sum_{k=0}^{\infty} \gamma^{k} r_{t+k+1}
$$

- $G_t$: recompensa acumulada desde el tiempo $t$; $r_{t+k+1}$: recompensa $k + 1$ pasos después; $\gamma$: factor de descuento entre 0 y 1.
:::

:::formula[Actualización de Q-learning]
$$
Q(s, a) \leftarrow Q(s, a) + \alpha\big(r + \gamma \max_{a'} Q(s', a') - Q(s, a)\big)
$$

- $Q(s, a)$: valor de la acción $a$ en el estado $s$; $r$: recompensa obtenida; $s'$: estado al que se llegó.
- $\max_{a'} Q(s', a')$: mejor valor disponible en $s'$, cero si el episodio terminó; $\alpha$: tasa de aprendizaje.
:::

:::formula[Valores en el pasillo]
$$
V_{\text{izq}} = 0.5\,\gamma, \qquad V_{\text{der}} = \gamma^{3}, \qquad V_{\text{izq}} = V_{\text{der}} \iff \gamma = \sqrt{0.5}
$$

- $V_{\text{izq}}$, $V_{\text{der}}$: valor de ir hacia cada estación desde la casilla inicial; $\gamma$: factor de descuento.
:::

:::formula[Política epsilon codiciosa]
$$
a = \begin{cases} \text{acción al azar} & \text{con probabilidad } \varepsilon \\ \arg\max_{a} Q(s, a) & \text{con probabilidad } 1 - \varepsilon \end{cases}
$$

- $\varepsilon$: probabilidad de explorar; $\arg\max_a Q(s, a)$: acción de mayor valor estimado.
:::
