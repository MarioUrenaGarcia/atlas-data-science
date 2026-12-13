---
id: algoritmo-de-baum-welch
titulo: Algoritmo de Baum-Welch
titulo_en: Baum-Welch algorithm
alias:
  - EM para modelos ocultos de Markov
  - reestimación de Baum-Welch
modulo: 10
submodulo: '10.8'
orden: 4
nivel: avanzado
prerrequisitos:
  - algoritmo-forward-backward
  - algoritmo-em
etiquetas:
  - modelos ocultos de Markov
  - estimación
  - algoritmo EM
  - máxima verosimilitud
resumen: >
  Estima los parámetros de un HMM a partir de las observaciones alternando un paso E, que calcula visitas y
  transiciones esperadas con forward-backward, y un paso M, que las convierte en frecuencias relativas.
formula: '\hat{a}_{ij} = \frac{\sum_{t=1}^{T-1} \xi_t(i, j)}{\sum_{t=1}^{T-1} \gamma_t(i)}, \qquad \hat{b}_j(k) = \frac{\sum_{t:\, o_t = k} \gamma_t(j)}{\sum_{t=1}^{T} \gamma_t(j)}'
visualizacion:
  componente: HMMViz
  parametros:
    modo: baum-welch
    escenario: casino
    pasos: 1000
    iteraciones: 40
referencias:
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

Si se conocieran los estados ocultos, estimar un modelo oculto de Markov sería contar: la probabilidad de pasar del dado honesto al cargado es el número de cambios de honesto a cargado entre el número de tiros con el honesto, y la probabilidad de seis con el dado cargado es la fracción de seises entre los tiros con el cargado. El problema es que los estados no se ven.

Baum-Welch sustituye los conteos imposibles por conteos esperados. Con un modelo provisional, forward-backward da la probabilidad de cada estado en cada tiempo y de cada transición entre tiempos consecutivos. Sumar esas probabilidades da cuántas veces, en promedio, se estuvo en cada estado y se pasó de uno a otro. Con esos conteos se recalculan los parámetros, y con el modelo nuevo se repite.

Cada vuelta mejora la verosimilitud de los datos o la deja igual. El método parte de una suposición burda y se va acercando a los parámetros que generaron los datos, aunque puede detenerse en un máximo local si la suposición inicial es mala.

## Definición

:::definicion[Iteración de Baum-Welch]
Con el modelo actual $\lambda$ y las observaciones $o_{1:T}$:

**Paso E.** Con las variables hacia adelante y hacia atrás se calculan
$$
\gamma_t(i) = P(X_t = i \mid o_{1:T}), \qquad \xi_t(i, j) = P(X_t = i, X_{t+1} = j \mid o_{1:T}) = \frac{\alpha_t(i)\, a_{ij}\, b_j(o_{t+1})\, \beta_{t+1}(j)}{P(o_{1:T})}.
$$

**Paso M.** Los parámetros nuevos son las frecuencias relativas esperadas:
$$
\hat{\pi}_i = \gamma_1(i), \qquad \hat{a}_{ij} = \frac{\sum_{t=1}^{T-1} \xi_t(i, j)}{\sum_{t=1}^{T-1} \gamma_t(i)}, \qquad \hat{b}_j(k) = \frac{\sum_{t:\, o_t = k} \gamma_t(j)}{\sum_{t=1}^{T} \gamma_t(j)}.
$$
:::

Es el algoritmo EM aplicado a un modelo con la cadena oculta como variable latente, y cumple $P(o_{1:T} \mid \hat{\lambda}) \ge P(o_{1:T} \mid \lambda)$.

:::nota[Qué significa cada símbolo]
- $\lambda = (\pi, \mathbf{A}, \mathbf{B})$: parámetros actuales; $\hat{\lambda}$: parámetros reestimados.
- $\gamma_t(i)$: probabilidad suavizada de estar en $i$ en el tiempo $t$.
- $\xi_t(i, j)$: probabilidad de estar en $i$ en $t$ y en $j$ en $t + 1$, dadas las observaciones.
- $\alpha_t$, $\beta_t$: variables hacia adelante y hacia atrás.
- $\hat{\pi}_i$, $\hat{a}_{ij}$, $\hat{b}_j(k)$: ley inicial, transiciones y emisiones reestimadas.
- $\sum_{t:\, o_t = k}$: suma sobre los tiempos en que se observó el símbolo $k$.
- $T$: longitud de la secuencia.
:::

## Cómo usar la visualización

Se generan observaciones con el modelo real y Baum-Welch parte de un modelo inicial burdo. Cada paso de la animación es una iteración. La gráfica superior traza la log-verosimilitud de cada iteración, que nunca baja, junto a la del modelo real en línea discontinua. Abajo, las barras apiladas comparan cada fila de la matriz de transición y cada ley de emisión estimadas con las reales. El panel muestra la log-verosimilitud, su aumento y los errores máximos.

Se controlan el escenario, el número de observaciones y el número de iteraciones.

Experimentos sugeridos:

- En el casino con 1000 tiros, observa que la log-verosimilitud sube rápido al principio y luego se aplana.
- Verifica que la probabilidad estimada de seis con el dado cargado se acerca a 0.5.
- Baja las observaciones a 100 y observa que la verosimilitud final supera por más a la del modelo real y que los parámetros estimados se alejan de los reales: se ajustan al ruido de la muestra.

## Ejemplo

Se tiene una secuencia de 4 días del modelo del clima y, en el paso E, forward-backward da las probabilidades suavizadas de lluvia $\gamma_t(2) = 0.2, 0.7, 0.9, 0.8$ y, para las transiciones de lluvia a lluvia, $\xi_t(2, 2) = 0.15, 0.65, 0.75$ en $t = 1, 2, 3$.

1. Visitas esperadas a lluvia en $t = 1, 2, 3$: $0.2 + 0.7 + 0.9 = 1.8$.
2. Transiciones esperadas de lluvia a lluvia: $0.15 + 0.65 + 0.75 = 1.55$.
3. Reestimación: $\hat{a}_{22} = 1.55/1.8 = 0.861$.
4. Si se limpió la casa los días 3 y 4, la emisión reestimada es $\hat{b}_2(\text{limpiar}) = (0.9 + 0.8)/(0.2 + 0.7 + 0.9 + 0.8) = 1.7/2.6 = 0.654$.
5. Con el modelo nuevo se repite el paso E; la verosimilitud de los 4 días no puede bajar.

:::figura[Baum-Welch en el escenario del clima con 500 días: la log-verosimilitud sube iteración tras iteración y las leyes de emisión estimadas se acercan a las reales.]{componente="HMMViz"}
```yaml
modo: baum-welch
escenario: clima
pasos: 500
iteraciones: 30
semilla: 1
```
:::

## Propiedades

- **Monotonía.** La log-verosimilitud no disminuye en ninguna iteración, como en todo algoritmo EM.
- **Máximos locales.** El resultado depende del modelo inicial; en la práctica se corre desde varios puntos de partida.
- **Etiquetas intercambiables.** Los estados solo se identifican hasta una permutación: si el modelo inicial es simétrico, el algoritmo no sabe cuál estado es cuál.
- **Más datos, mejores estimaciones.** Con secuencias largas los parámetros estimados se concentran alrededor de los reales; con pocas observaciones las emisiones parecidas, como en el ADN, se estiman mal.

:::figura[Propiedad de datos y separación: en el ADN, aun con 2000 bases, las emisiones de dentro y fuera de las islas se parecen y la estimación mejora despacio.]{componente="HMMViz"}
```yaml
modo: baum-welch
escenario: adn
pasos: 2000
iteraciones: 60
```
:::

## Errores comunes

- **Tomar una verosimilitud mayor que la del modelo real como señal de éxito.** El máximo de la verosimilitud en la muestra casi siempre supera a la del modelo que generó los datos, porque se ajusta también a su ruido; con pocos datos la diferencia crece y los parámetros estimados pueden quedar lejos de los reales.
- **Detenerse en la primera iteración con poco aumento.** El aumento puede ser pequeño en una meseta y volver a crecer; se usa un criterio sobre varias iteraciones.
- **Inicializar con un modelo simétrico.** Si los dos estados empiezan con los mismos parámetros, forward-backward los trata igual y las iteraciones nunca los separan.

:::figura[Error común: con solo 100 tiros del casino, la log-verosimilitud final supera a la del modelo real, aunque los parámetros estimados quedan lejos de los reales.]{componente="HMMViz"}
```yaml
modo: baum-welch
escenario: casino
pasos: 100
iteraciones: 40
```
:::

## Conexiones

Es el [[algoritmo-em]] aplicado al [[modelo-oculto-de-markov]], con el [[algoritmo-forward-backward]] como paso E. Busca el estimador de [[maxima-verosimilitud]] maximizando la [[log-verosimilitud]] sin observar los estados. Una alternativa más rápida y burda reemplaza las probabilidades suavizadas por el camino del [[algoritmo-de-viterbi]] y cuenta sobre él.

## Formulario

:::formula[Probabilidad de transición conjunta]
$$
\xi_t(i, j) = \frac{\alpha_t(i)\, a_{ij}\, b_j(o_{t+1})\, \beta_{t+1}(j)}{P(o_{1:T})}
$$

- $\xi_t(i, j)$: probabilidad de pasar de $i$ en $t$ a $j$ en $t + 1$, dadas las observaciones.
- $\alpha_t(i)$, $\beta_{t+1}(j)$: variables hacia adelante y hacia atrás.
- $a_{ij}$: transición; $b_j(o_{t+1})$: emisión.
- $P(o_{1:T})$: verosimilitud de las observaciones.
:::

:::formula[Reestimación de transiciones]
$$
\hat{a}_{ij} = \frac{\sum_{t=1}^{T-1} \xi_t(i, j)}{\sum_{t=1}^{T-1} \gamma_t(i)}
$$

- $\hat{a}_{ij}$: probabilidad de transición reestimada.
- $\gamma_t(i)$: probabilidad suavizada del estado $i$ en $t$.
- $T$: longitud de la secuencia.
:::

:::formula[Reestimación de emisiones]
$$
\hat{b}_j(k) = \frac{\sum_{t:\, o_t = k} \gamma_t(j)}{\sum_{t=1}^{T} \gamma_t(j)}
$$

- $\hat{b}_j(k)$: probabilidad reestimada de emitir $k$ desde $j$.
- $\sum_{t:\, o_t = k}$: suma sobre los tiempos en que se observó $k$.
:::

:::formula[Ley inicial reestimada]
$$
\hat{\pi}_i = \gamma_1(i)
$$

- $\hat{\pi}_i$: probabilidad inicial reestimada del estado $i$.
- $\gamma_1(i)$: probabilidad suavizada del estado $i$ en el primer tiempo.
:::
