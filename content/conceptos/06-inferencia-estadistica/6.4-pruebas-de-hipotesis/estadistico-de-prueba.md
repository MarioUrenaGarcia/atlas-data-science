---
id: estadistico-de-prueba
titulo: Estadístico de prueba
titulo_en: Test statistic
alias:
  - estadístico de contraste
  - estadístico del test
modulo: 6
submodulo: '6.4'
orden: 2
nivel: basico
prerrequisitos:
  - hipotesis-nula-y-alternativa
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - estadístico
  - distribución nula
resumen: >
  Es una función de los datos que resume cuánto se alejan de lo esperado bajo la hipótesis nula y cuya
  distribución bajo esa hipótesis es conocida, lo que permite decidir si el alejamiento es inusual.
formula: 'Z = \frac{\bar{X} - \mu_0}{\sigma/\sqrt{n}} \sim \mathcal{N}(0, 1)\ \text{bajo}\ H_0'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.3
    n: 30
    verdad: alternativa
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
publicado: true
---

## Intuición

Para decidir si los datos contradicen la hipótesis nula hace falta reducirlos a un solo número que mida la discrepancia. Con el contenido de unas tabletas de analgésico, la diferencia entre la media muestral y los 500 mg declarados es un buen comienzo, pero 2 mg pueden ser mucho o poco según la variabilidad y el tamaño de muestra. Dividir la diferencia entre su error estándar da una medida sin unidades: cuántos errores estándar se aleja la muestra de lo esperado.

Lo esencial de un **estadístico de prueba** es que su distribución bajo $H_0$ se conoce. Eso permite responder la pregunta clave: si $H_0$ fuera cierta, ¿qué tan raro sería obtener un valor como el observado? Valores en las colas de esa distribución son evidencia contra $H_0$.

## Definición

:::definicion[Estadístico de prueba]
Un **estadístico de prueba** es una función $T(\mathbf{X})$ de la muestra cuya distribución, cuando $H_0$ es cierta, es conocida (exacta o aproximadamente) y no depende de parámetros desconocidos. Valores extremos de $T$ en la dirección de $H_1$ se consideran evidencia contra $H_0$.
:::

Ejemplos: $Z = (\bar{X} - \mu_0)/(\sigma/\sqrt{n})$ con distribución $\mathcal{N}(0, 1)$; $T = (\bar{X} - \mu_0)/(S/\sqrt{n})$ con distribución $t_{n-1}$; el estadístico ji cuadrada de Pearson con distribución aproximada $\chi^2$. Muchos se construyen a partir de un pivote evaluado en el valor de la nula.

:::nota[Qué significa cada símbolo]
- $T(\mathbf{X})$: estadístico de prueba, función de la muestra $\mathbf{X}$.
- $\bar{X}$: media muestral; $\mu_0$: media bajo $H_0$; $\sigma$: desviación conocida; $S$: desviación muestral; $n$: tamaño.
- $\mathcal{N}(0, 1)$: normal estándar; $t_{n-1}$: $t$ de Student con $n - 1$ grados de libertad.
:::

## Cómo usar la visualización

Cada punto es el estadístico $Z$ de un estudio simulado con efecto real 0.3 y $n = 30$. La curva azul es la distribución de $Z$ si $H_0$ fuera cierta; la naranja, su distribución real. Los estudios que caen en las colas de la curva azul rechazan $H_0$.

Experimentos sugeridos:

1. Observar la nube de puntos: se centra en $0.3\sqrt{30} = 1.64$, no en 0.
2. Cambiar a datos generados bajo la nula: los puntos se centran en 0 y casi todos caen en la zona de no rechazo.
3. Subir $n$ a 120: el centro se mueve a $3.3$, porque el estadístico crece con $\sqrt{n}$ cuando hay efecto.

## Ejemplo

Tabletas con $\mu_0 = 500$ mg, $\sigma = 6$ mg, $n = 25$ y $\bar{x} = 497.8$ mg.

1. Error estándar: $6/\sqrt{25} = 1.2$ mg.
2. Estadístico: $z = (497.8 - 500)/1.2 = -1.83$.
3. Bajo $H_0$, $Z \sim \mathcal{N}(0, 1)$: un valor tan alejado como $|z| = 1.83$ o más ocurre con probabilidad $0.067$.
4. Si se desconociera $\sigma$ y $s = 6.4$, se usaría $t = -2.2/(6.4/5) = -1.72$ con 24 grados de libertad.

:::figura[Lotes de tabletas analizados bajo la nula: el estadístico se reparte como una normal estándar.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 25
verdad: nula
```
:::

## Propiedades

- **Distribución nula conocida:** es lo que permite calcular valores críticos y valores p.
- **Sensibilidad al efecto:** bajo $H_1$, su distribución se desplaza; cuanto más, mayor la potencia.
- **Invariancia a las unidades:** al estandarizar, la decisión no depende de medir en miligramos o en gramos.
- **Elección:** entre varios estadísticos posibles, conviene el que da mayor potencia para la alternativa de interés.

:::figura[El mismo efecto con 120 observaciones: la distribución real del estadístico se aleja mucho de la nula.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.3
n: 120
verdad: alternativa
```
:::

## Errores comunes

- **Usar la diferencia cruda como estadístico.** Sin dividir entre el error estándar no se sabe si es grande.
- **Usar la distribución equivocada.** Con $\sigma$ estimada y pocos datos corresponde la $t$, no la normal.
- **Olvidar que la distribución nula depende de supuestos.** Independencia, normalidad o tamaño de muestra suficiente.

:::figura[Con una sola observación el estadístico de un efecto real apenas se distingue de la distribución nula.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.3
n: 1
verdad: alternativa
```
:::

## Conexiones

El estadístico concreta la comparación entre [[hipotesis-nula-y-alternativa]] y define la [[region-de-rechazo-y-valor-critico]] y el [[valor-p]]. Muchos se derivan de un [[estadistico-pivote]] y usan el [[error-estandar]].

## Formulario

:::formula[Estadístico z]
$$
Z = \frac{\bar{X} - \mu_0}{\sigma/\sqrt{n}}
$$

- $Z$: estadístico; $\bar{X}$: media muestral; $\mu_0$: media bajo $H_0$; $\sigma$: desviación conocida; $n$: tamaño.
:::

:::formula[Estadístico t]
$$
T = \frac{\bar{X} - \mu_0}{S/\sqrt{n}} \sim t_{n-1}\ \text{bajo}\ H_0
$$

- $T$: estadístico; $\bar{X}$: media muestral; $\mu_0$: media bajo $H_0$; $S$: desviación muestral; $n$: tamaño; $t_{n-1}$: Student con $n - 1$ grados de libertad.
:::
