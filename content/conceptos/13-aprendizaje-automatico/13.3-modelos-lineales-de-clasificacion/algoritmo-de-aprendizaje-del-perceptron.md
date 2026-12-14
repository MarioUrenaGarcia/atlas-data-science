---
id: algoritmo-de-aprendizaje-del-perceptron
titulo: Algoritmo de aprendizaje del perceptrón
titulo_en: Perceptron learning algorithm
alias:
  - regla del perceptrón
  - teorema de convergencia de Novikoff
modulo: 13
submodulo: '13.3'
orden: 2
nivel: basico
prerrequisitos:
  - perceptron
etiquetas:
  - clasificación
  - aprendizaje en línea
  - modelos lineales
  - convergencia
resumen: >
  Regla que recorre los datos y, ante cada punto mal clasificado, suma a los pesos la tasa por la etiqueta por
  el punto. Si las clases son linealmente separables, termina tras un número finito de errores.
formula: '\text{si } y_i\, \tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i \le 0: \quad \tilde{\mathbf{w}} \leftarrow \tilde{\mathbf{w}} + \eta\, y_i\, \tilde{\mathbf{x}}_i'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: perceptron
    separacion: 3.5
    tasa: 1
    puntos: 60
    semilla: 18
referencias:
  - clave: bishop
  - clave: hastie-esl
publicado: true
---

## Intuición

Un perceptrón empieza con pesos en cero y no sabe nada. Se le muestran los casos uno por uno. Si clasifica bien un caso, no cambia nada. Si se equivoca, corrige los pesos en la dirección de ese caso: si el caso era positivo, suma sus variables a los pesos; si era negativo, las resta. Así, la próxima vez que vea ese caso, su puntaje estará más cerca de tener el signo correcto.

Cada corrección gira y desplaza la frontera hacia el punto que causó el error. A veces una corrección arregla un punto y descompone otro, pero si existe una recta que separa las clases, las correcciones terminan: el teorema de Novikoff garantiza que el número total de errores está acotado por una cantidad que depende de qué tan separadas están las clases.

Si las clases no son separables, el algoritmo nunca termina y la frontera sigue saltando. En la práctica se limita el número de pasadas por los datos o se usan variantes, como promediar los pesos.

## Definición

:::definicion[Algoritmo del perceptrón]
Con datos $(\mathbf{x}_i, y_i)$, $y_i \in \{-1, +1\}$, tasa $\eta > 0$ y pesos iniciales $\tilde{\mathbf{w}} = \mathbf{0}$:

1. Recorrer los datos en orden.
2. Si $y_i\, \tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i \le 0$ (error o empate), actualizar $\tilde{\mathbf{w}} \leftarrow \tilde{\mathbf{w}} + \eta\, y_i\, \tilde{\mathbf{x}}_i$.
3. Repetir pasadas (épocas) hasta que una pasada completa no tenga errores o se alcance un límite.
:::

:::teorema[Convergencia de Novikoff]
Si existe $\tilde{\mathbf{u}}$ con $\|\tilde{\mathbf{u}}\| = 1$ y $y_i\, \tilde{\mathbf{u}}^\top \tilde{\mathbf{x}}_i \ge \gamma > 0$ para todo $i$, y $\|\tilde{\mathbf{x}}_i\| \le R$, el algoritmo hace a lo más $(R/\gamma)^2$ actualizaciones.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: variables del punto $i$; $\tilde{\mathbf{x}}_i = (1, \mathbf{x}_i)$: vector aumentado.
- $y_i$: etiqueta, $+1$ o $-1$.
- $\tilde{\mathbf{w}}$: pesos con el sesgo.
- $\eta$: tasa de aprendizaje.
- $y_i\, \tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i$: margen funcional; es positivo si el punto está bien clasificado.
- $\tilde{\mathbf{u}}$: separador de norma 1; $\gamma$: su margen mínimo.
- $R$: mayor norma de los puntos aumentados.
:::

## Cómo usar la visualización

Cada paso de la animación es una actualización. El punto que la causa se agranda, la frontera anterior queda punteada y la nueva aparece sólida; los puntos con anillo siguen mal clasificados. La fórmula de arriba muestra la cuenta del paso: pesos anteriores más tasa por etiqueta por punto. El panel indica la época, los errores restantes, el margen geométrico de la frontera actual y, si el algoritmo converge, la cota de Novikoff. A la derecha se traza el número de errores después de cada actualización.

Se controlan la separación, la tasa de aprendizaje y el número de puntos.

Experimentos sugeridos:

- Avanza paso a paso y verifica que cada actualización mueve la frontera hacia el punto agrandado.
- Cambia la tasa de 1 a 0.1 y observa que la secuencia de fronteras es la misma: con pesos iniciales en cero, la tasa solo cambia la escala.
- Reduce la separación y observa que hacen falta más actualizaciones, como predice la cota $(R/\gamma)^2$.

## Ejemplo

Tres puntos con $\eta = 1$: $A = (2, 1)$ con $y = +1$, $B = (-1, -2)$ con $y = -1$ y $C = (1, -1)$ con $y = -1$. Pesos iniciales $(0, 0, 0)$.

1. $A$: puntaje $0$, empate; se actualiza: $\tilde{\mathbf{w}} = (0, 0, 0) + (1, 2, 1) = (1, 2, 1)$.
2. $B$: puntaje $1 - 2 - 2 = -3$, con $y = -1$ el margen es $3 > 0$; no cambia.
3. $C$: puntaje $1 + 2 - 1 = 2$, con $y = -1$ el margen es $-2$; se actualiza: $\tilde{\mathbf{w}} = (1, 2, 1) - (1, 1, -1) = (0, 1, 2)$.
4. Segunda época: $A$ da $0 + 2 + 2 = 4$, $B$ da $-1 - 4 = -5$ y $C$ da $1 - 2 = -1$; todos con el signo correcto.
5. El algoritmo termina con la frontera $x_1 + 2x_2 = 0$ tras 2 actualizaciones.

:::figura[El ejemplo de la regla en acción con grupos moderadamente separados: cada actualización gira la frontera hacia el punto mal clasificado hasta que no quedan errores.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 3.5
tasa: 1
puntos: 30
semilla: 2
```
:::

## Propiedades

- **Convergencia finita.** Con datos separables, a lo más $(R/\gamma)^2$ actualizaciones.
- **Pesos como suma de puntos.** El vector final es una combinación de los puntos mal clasificados: $\tilde{\mathbf{w}} = \eta \sum_i \alpha_i y_i \tilde{\mathbf{x}}_i$, con $\alpha_i$ el número de veces que el punto $i$ causó una actualización; esto permite una versión con núcleos.
- **Escala de la tasa.** Con pesos iniciales en cero, la tasa no cambia las predicciones.
- **Solución no única.** La frontera final depende del orden de los datos y no maximiza el margen; las máquinas de vectores de soporte buscan la de margen máximo.

:::figura[Propiedad de convergencia con clases cercanas: con separación 2.5 los datos siguen siendo separables, pero hacen falta unas 20 épocas y decenas de actualizaciones antes de que no queden errores.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 2.5
tasa: 1
puntos: 60
epocas: 50
semilla: 133
```
:::

## Errores comunes

- **Esperar convergencia con datos no separables.** El algoritmo cicla indefinidamente; hay que limitar las épocas.
- **Pensar que la tasa acelera el aprendizaje.** Con inicio en cero, $\eta$ solo escala los pesos.
- **Confundir la frontera encontrada con la mejor.** Es una de muchas fronteras separadoras y puede quedar muy cerca de algunos puntos.

:::figura[Error común: datos no separables. Con separación 1, después de 20 épocas el algoritmo no converge y el número de errores sube y baja sin estabilizarse.]{componente="LinearClassifierLab"}
```yaml
modo: perceptron
separacion: 1
tasa: 1
puntos: 40
epocas: 20
```
:::

## Conexiones

Entrena el [[perceptron]] y produce una [[frontera-de-decision-lineal]]. Su actualización se parece a un paso de [[descenso-de-gradiente]] estocástico sobre una pérdida lineal por partes, y la [[descenso-de-gradiente-para-regresion-logistica|regresión logística con gradiente]] es su versión suave. Su margen y su cota se relacionan con la [[dimension-vc]] de los clasificadores lineales.

## Formulario

:::formula[Actualización del perceptrón]
$$
\tilde{\mathbf{w}} \leftarrow \tilde{\mathbf{w}} + \eta\, y_i\, \tilde{\mathbf{x}}_i \quad \text{si } y_i\, \tilde{\mathbf{w}}^\top \tilde{\mathbf{x}}_i \le 0
$$

- $\eta$: tasa; $y_i$: etiqueta; $\tilde{\mathbf{x}}_i$: punto aumentado.
:::

:::formula[Cota de Novikoff]
$$
\#\text{actualizaciones} \le \Big(\frac{R}{\gamma}\Big)^2
$$

- $R$: mayor norma de los puntos aumentados.
- $\gamma$: margen de un separador de norma 1.
:::

:::formula[Margen geométrico]
$$
\gamma(\tilde{\mathbf{w}}) = \min_i \frac{y_i\,(w_0 + \mathbf{w}^\top \mathbf{x}_i)}{\|\mathbf{w}\|}
$$

- Distancia con signo del punto más cercano a la frontera; positivo si todos están bien clasificados.
:::
