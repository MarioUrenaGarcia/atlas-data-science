---
id: prueba-t-pareada
titulo: Prueba t pareada
titulo_en: Paired t-test
alias:
  - prueba t para muestras relacionadas
  - prueba t de diferencias
modulo: 6
submodulo: '6.4'
orden: 22
nivel: basico
prerrequisitos:
  - prueba-t-de-una-muestra
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - datos pareados
  - medidas repetidas
resumen: >
  Cuando cada observación de un grupo tiene una pareja natural en el otro, como antes y después en el mismo
  paciente, se analizan las diferencias por par con una prueba t de una muestra. Elimina la variación entre sujetos.
formula: 'T = \frac{\bar{D}}{S_D/\sqrt{n}} \sim t_{n-1},\qquad D_i = X_i - Y_i'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: t
    prueba: pareada
    n1: 10
    diferencia: 0.5
    correlacion: 0.8
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Para evaluar un medicamento contra la hipertensión se mide la presión de cada paciente antes y después del tratamiento. Las presiones varían mucho entre pacientes, pero cada paciente sirve de su propio control: lo que interesa es cuánto bajó la presión de cada uno. Analizar las diferencias por paciente elimina la enorme variación entre personas y deja solo el efecto del tratamiento y el ruido de medición.

La **prueba $t$ pareada** es exactamente eso: una prueba $t$ de una muestra sobre las diferencias. Su potencia depende de la correlación entre las dos mediciones; cuanto más se parecen las mediciones de un mismo sujeto, más se reduce la varianza de las diferencias y más fácil es detectar el efecto.

## Definición

:::definicion[Prueba t pareada]
Con pares $(X_i, Y_i)$, $i = 1, \dots, n$, y diferencias $D_i = X_i - Y_i$ normales con media $\mu_D$, para $H_0: \mu_D = 0$:
$$
T = \frac{\bar{D}}{S_D/\sqrt{n}} \sim t_{n-1}\ \text{bajo}\ H_0.
$$
:::

La varianza de una diferencia es $\operatorname{Var}(D) = \sigma_X^2 + \sigma_Y^2 - 2\rho\sigma_X\sigma_Y$: con correlación $\rho$ positiva es mucho menor que la suma de varianzas que usaría una prueba para grupos independientes.

:::nota[Qué significa cada símbolo]
- $X_i$, $Y_i$: mediciones del par $i$; $D_i$: diferencia; $n$: número de pares.
- $\bar{D}$, $S_D$: media y desviación de las diferencias; $\mu_D$: media poblacional de las diferencias.
- $\sigma_X$, $\sigma_Y$: desviaciones; $\rho$: correlación dentro del par.
:::

## Cómo usar la visualización

Diez pares con diferencia real de 0.5 desviaciones y correlación 0.8 entre las dos mediciones. A la izquierda, cada par está unido por una línea; a la derecha, el estadístico sobre la $t_9$.

Experimentos sugeridos:

1. Con correlación 0.8 la potencia es alta pese a solo 10 pares.
2. Bajar la correlación a 0: la potencia cae, porque ya no se elimina la variación entre sujetos.
3. Cambiar a la prueba de dos muestras con los mismos tamaños y efecto: la vista simula dos grupos independientes, sin la correlación de los pares, y la potencia cae mucho.

## Ejemplo

Presión sistólica de 6 pacientes antes y después: (150, 144), (142, 140), (160, 151), (155, 150), (148, 147), (158, 149).

1. Diferencias: 6, 2, 9, 5, 1, 9.
2. $\bar{d} = 5.33$, $s_D = 3.39$.
3. $t = 5.33/(3.39/\sqrt{6}) = 3.86$ con 5 grados de libertad.
4. $p = 0.012$: la presión bajó.
5. Tratadas como grupos independientes, la variación entre pacientes (de 140 a 160) ocultaría casi por completo el efecto.

:::figura[Seis pares con un efecto grande y mediciones muy correlacionadas, como los pacientes.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: pareada
n1: 6
diferencia: 1.5
correlacion: 0.9
```
:::

## Propiedades

- **Equivale a una prueba t de una muestra** sobre las diferencias.
- **Ganancia de potencia** creciente con la correlación positiva dentro de los pares.
- **Supuesto:** normalidad de las diferencias, no de cada medición.
- **Diseños cruzados y antes-después** son sus aplicaciones típicas.

:::figura[Correlación 0: el emparejamiento ya no ayuda y la potencia baja.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: pareada
n1: 10
diferencia: 0.5
correlacion: 0
```
:::

## Errores comunes

- **Analizar datos pareados como independientes.** Se pierde potencia y el error estándar es incorrecto.
- **Emparejar datos que no lo son.** Ordenar dos grupos y restarlos no crea pares.
- **Olvidar efectos de orden o de aprendizaje** en diseños antes-después sin grupo control.

:::figura[Dos grupos independientes de 10 con el mismo efecto, sin la correlación que da el emparejamiento: la prueba de dos muestras rechaza en 18 % de los estudios, frente a 57 % de la prueba pareada con correlación 0.8.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 10
n2: 10
diferencia: 0.5
```
:::

## Conexiones

Es la [[prueba-t-de-una-muestra]] aplicada a diferencias y contrasta con la [[prueba-t-de-dos-muestras]]. Para respuestas binarias pareadas se usa la [[prueba-de-mcnemar]].

## Formulario

:::formula[Estadístico pareado]
$$
T = \frac{\bar{D}}{S_D/\sqrt{n}}
$$

- $T$: estadístico, $t$ con $n - 1$ grados de libertad bajo $H_0$; $\bar{D}$, $S_D$: media y desviación de las diferencias dentro de cada par; $n$: número de pares.
:::

:::formula[Varianza de la diferencia]
$$
\operatorname{Var}(X - Y) = \sigma_X^2 + \sigma_Y^2 - 2\rho\,\sigma_X\sigma_Y
$$

- $X$, $Y$: las dos mediciones de un par; $\sigma_X^2$, $\sigma_Y^2$: sus varianzas; $\rho$: correlación dentro del par.
:::
