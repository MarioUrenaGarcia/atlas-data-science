---
id: intervalo-para-la-diferencia-de-medias
titulo: Intervalo para la diferencia de medias
titulo_en: Confidence interval for a difference of means
alias:
  - intervalo de dos muestras
  - intervalo de Welch
  - intervalo con varianza combinada
modulo: 6
submodulo: '6.3'
orden: 7
nivel: intermedio
prerrequisitos:
  - intervalo-de-confianza-para-la-media-z-y-t
etiquetas:
  - inferencia
  - intervalos
  - dos muestras
  - comparación de grupos
resumen: >
  Compara las medias de dos grupos independientes. Si las varianzas son iguales se combina su estimación;
  si no, la corrección de Welch ajusta el error estándar y los grados de libertad.
formula: '(\bar{X}_1 - \bar{X}_2) \pm t_{\nu,\,1-\alpha/2}\sqrt{\frac{S_1^2}{n_1} + \frac{S_2^2}{n_2}}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: diferencia
    combinada: true
    n1: 8
    n2: 24
    sigma1: 4
    sigma2: 1
    diferencia: 2
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: wasserman
  - clave: montgomery-doe
publicado: true
---

## Intuición

Dos variedades de trigo se siembran en parcelas distintas y se mide su rendimiento. Interesa cuánto rinde más una que otra, con su incertidumbre. La diferencia de los promedios estima la diferencia de medias, y su error estándar combina la variabilidad de los dos grupos.

Hay dos maneras de estimar ese error estándar. Si se supone que ambas variedades tienen la misma variabilidad, se combinan las dos varianzas en una sola estimación, más estable. Si no, la corrección de **Welch** usa cada varianza por separado y ajusta los grados de libertad. El supuesto de igualdad parece inofensivo, pero cuando el grupo pequeño es el más variable el intervalo combinado se vuelve demasiado estrecho y su cobertura cae. Por eso Welch es la opción por defecto en la práctica.

## Definición

:::definicion[Intervalos para dos medias independientes]
Sean dos muestras normales independientes de tamaños $n_1$, $n_2$ con medias $\bar{X}_1$, $\bar{X}_2$ y varianzas $S_1^2$, $S_2^2$.

- **Varianza combinada** (supone $\sigma_1 = \sigma_2$): $S_p^2 = \frac{(n_1 - 1)S_1^2 + (n_2 - 1)S_2^2}{n_1 + n_2 - 2}$ y
$$
(\bar{X}_1 - \bar{X}_2) \pm t_{n_1 + n_2 - 2,\,1-\alpha/2}\,S_p\sqrt{\frac{1}{n_1} + \frac{1}{n_2}}.
$$
- **Welch:** $(\bar{X}_1 - \bar{X}_2) \pm t_{\nu,\,1-\alpha/2}\sqrt{S_1^2/n_1 + S_2^2/n_2}$, con
$$
\nu = \frac{(S_1^2/n_1 + S_2^2/n_2)^2}{\frac{(S_1^2/n_1)^2}{n_1 - 1} + \frac{(S_2^2/n_2)^2}{n_2 - 1}}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\bar{X}_1$, $\bar{X}_2$: medias muestrales; $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños.
- $\sigma_1$, $\sigma_2$: desviaciones poblacionales; $S_p^2$: varianza combinada.
- $\nu$: grados de libertad de Welch-Satterthwaite; $t_{\nu,\,q}$: cuantil de Student.
:::

## Cómo usar la visualización

Dos grupos con diferencia de medias 2: el primero tiene 8 datos con desviación 4 y el segundo, 24 datos con desviación 1. El interruptor elige entre varianza combinada y Welch; los controles cambian tamaños y desviaciones.

Experimentos sugeridos:

1. Con varianza combinada, la cobertura cae muy por debajo de 95 %: el grupo pequeño es el más variable.
2. Desactivar la varianza combinada (Welch): la cobertura vuelve a cerca de 95 %.
3. Igualar las desviaciones a 2: los dos métodos coinciden casi por completo.

## Ejemplo

Rendimiento en t/ha: variedad A en 6 parcelas, $\bar{x}_1 = 12.617$ y $s_1^2 = 0.358$; variedad B en 8 parcelas, $\bar{x}_2 = 11.425$ y $s_2^2 = 0.194$.

1. Diferencia: $\bar{x}_1 - \bar{x}_2 = 1.192$.
2. Combinada: $s_p^2 = (5 \times 0.358 + 7 \times 0.194)/12 = 0.262$, con 12 grados de libertad: $(0.589,\ 1.794)$.
3. Welch: error estándar $\sqrt{0.358/6 + 0.194/8} = 0.290$, $\nu = 8.84$, intervalo $(0.535,\ 1.849)$.
4. Ambos excluyen el 0: la variedad A rinde más, entre medio y casi dos toneladas por hectárea.

:::figura[Grupos de 6 y 8 parcelas con desviaciones parecidas a las del ejemplo, usando Welch.]{componente="IntervalCoverage"}
```yaml
modo: diferencia
combinada: false
n1: 6
n2: 8
sigma1: 0.6
sigma2: 0.44
diferencia: 1.2
```
:::

## Propiedades

- **Exactitud del combinado** cuando las varianzas son iguales y los datos normales.
- **Welch es casi tan bueno** cuando las varianzas son iguales y mucho mejor cuando no lo son.
- **Grados de libertad de Welch** entre $\min(n_1, n_2) - 1$ y $n_1 + n_2 - 2$.
- **Datos pareados:** si las observaciones vienen en pares, se usa el intervalo $t$ de una muestra sobre las diferencias, no este.

:::figura[Varianzas iguales y grupos de 10: la cobertura del intervalo combinado es exactamente 95 % (95 % también en estas 500 muestras simuladas).]{componente="IntervalCoverage"}
```yaml
modo: diferencia
combinada: true
n1: 10
n2: 10
sigma1: 2
sigma2: 2
diferencia: 2
```
:::

## Errores comunes

- **Suponer varianzas iguales sin motivo.** Si el grupo pequeño es más variable, el intervalo combinado es demasiado estrecho.
- **Tratar datos pareados como independientes.** Se pierde la reducción de varianza que da el emparejamiento.
- **Concluir "no hay diferencia" porque el intervalo contiene 0.** Solo indica que los datos no la descartan.

:::figura[Ahora el grupo grande es el más variable: el intervalo combinado se vuelve demasiado ancho y cubre de más.]{componente="IntervalCoverage"}
```yaml
modo: diferencia
combinada: true
n1: 24
n2: 8
sigma1: 4
sigma2: 1
diferencia: 2
```
:::

## Conexiones

Extiende el [[intervalo-de-confianza-para-la-media-z-y-t]] a dos grupos y usa la [[distribucion-t-de-student]]. Para decidir si las varianzas difieren se usa el [[intervalo-para-la-razon-de-varianzas]].

## Formulario

:::formula[Varianza combinada]
$$
S_p^2 = \frac{(n_1 - 1)S_1^2 + (n_2 - 1)S_2^2}{n_1 + n_2 - 2}
$$

- $S_p^2$: varianza combinada; $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños.
:::

:::formula[Intervalo combinado]
$$
(\bar{X}_1 - \bar{X}_2) \pm t_{n_1 + n_2 - 2,\,1-\alpha/2}\,S_p\sqrt{\frac{1}{n_1} + \frac{1}{n_2}}
$$

- $\bar{X}_1$, $\bar{X}_2$: medias muestrales; $n_1$, $n_2$: tamaños; $S_p$: desviación combinada; $t_{n_1+n_2-2,\,1-\alpha/2}$: cuantil de Student; $1 - \alpha$: nivel de confianza.
:::

:::formula[Intervalo de Welch]
$$
(\bar{X}_1 - \bar{X}_2) \pm t_{\nu,\,1-\alpha/2}\sqrt{\frac{S_1^2}{n_1} + \frac{S_2^2}{n_2}}
$$

- $\bar{X}_1$, $\bar{X}_2$: medias muestrales; $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños; $t_{\nu,\,1-\alpha/2}$: cuantil de Student; $\nu$: grados de libertad de Welch-Satterthwaite; $1 - \alpha$: nivel de confianza.
:::

:::formula[Grados de libertad de Welch]
$$
\nu = \frac{(S_1^2/n_1 + S_2^2/n_2)^2}{\frac{(S_1^2/n_1)^2}{n_1 - 1} + \frac{(S_2^2/n_2)^2}{n_2 - 1}}
$$

- $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños; $\nu$ no es entero y se usa tal cual en el cuantil de Student.
:::
