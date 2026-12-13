---
id: malinterpretaciones-del-valor-p
titulo: Malinterpretaciones del valor p
titulo_en: Misinterpretations of the p-value
alias:
  - errores al interpretar el valor p
  - falacias del valor p
modulo: 6
submodulo: '6.4'
orden: 9
nivel: intermedio
prerrequisitos:
  - valor-p
etiquetas:
  - inferencia
  - valor p
  - interpretación
  - errores frecuentes
resumen: >
  El valor p no es la probabilidad de que la hipótesis nula sea cierta, ni la de que el resultado se deba al
  azar, ni mide el tamaño del efecto. Varía mucho entre réplicas y depende del tamaño de muestra.
formula: 'p = P(\text{datos tan extremos} \mid H_0) \ne P(H_0 \mid \text{datos})'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: valor-p
    efecto: 0.5
    n: 10
referencias:
  - clave: wasserman
  - clave: gelman-bda
  - clave: mcelreath
publicado: true
---

## Intuición

Pocas cantidades de la estadística se malinterpretan tanto como el valor p. La confusión más común invierte el condicional: el valor p es la probabilidad de datos tan extremos **si** la nula fuera cierta, no la probabilidad de que la nula sea cierta **dados** los datos. Son tan distintas como "la probabilidad de que un mexicano sea presidente" y "la probabilidad de que el presidente sea mexicano".

Otras confusiones frecuentes: creer que $p = 0.03$ significa que hay 97 % de probabilidad de que el efecto sea real, que un valor p pequeño indica un efecto grande, o que dos estudios con $p = 0.04$ y $p = 0.06$ se contradicen. Además, el valor p de un mismo experimento repetido varía muchísimo: con potencia moderada puede salir 0.001 en una réplica y 0.4 en otra.

## Definición

:::definicion[Lo que el valor p es y no es]
El valor p es $P_{H_0}(T \text{ al menos tan extremo como } t_{\text{obs}})$. **No** es:

1. la probabilidad de que $H_0$ sea cierta;
2. la probabilidad de que los resultados se deban al azar;
3. una medida del tamaño o la importancia del efecto;
4. la probabilidad de que una réplica sea significativa.
:::

Para obtener $P(H_0 \mid \text{datos})$ se necesita una probabilidad previa de $H_0$ y la potencia. Con una proporción previa $\pi$ de hipótesis verdaderas, potencia $1 - \beta$ y nivel $\alpha$, la proporción de resultados significativos que corresponden a efectos reales es
$$
\text{VPP} = \frac{\pi(1 - \beta)}{\pi(1 - \beta) + (1 - \pi)\alpha}.
$$

:::nota[Qué significa cada símbolo]
- $p$: valor p; $T$: estadístico; $t_{\text{obs}}$: valor observado; $H_0$: hipótesis nula.
- VPP: valor predictivo positivo de un resultado significativo.
- $\pi$: proporción previa de hipótesis alternativas verdaderas; $1 - \beta$: potencia; $\alpha$: nivel.
:::

## Cómo usar la visualización

Mil réplicas del mismo estudio, con efecto real 0.5 y $n = 10$. El histograma muestra cuánto varía el valor p entre réplicas idénticas.

Experimentos sugeridos:

1. Observar el histograma: los valores p van desde menos de 0.001 hasta más de 0.5 en el mismo experimento.
2. Contar la proporción con $p < 0.05$: es la potencia, cercana a 0.35.
3. Subir $n$ a 50: el histograma se comprime contra 0 y los valores p se vuelven más estables.

## Ejemplo

Un campo de investigación donde el 10 % de las hipótesis probadas son ciertas, con potencia 0.8 y $\alpha = 0.05$.

1. De 1000 hipótesis, 100 son ciertas y 900 falsas.
2. Significativas verdaderas: $100 \times 0.8 = 80$; falsas: $900 \times 0.05 = 45$.
3. VPP $= 80/125 = 0.64$: un resultado con $p < 0.05$ tiene 36 % de probabilidad de ser un falso positivo, no 5 %.
4. Con potencia 0.35: $35/(35 + 45) = 0.44$, menos de la mitad.

:::figura[Campo con 10 % de hipótesis verdaderas y potencia moderada: muchos hallazgos publicados son falsos positivos.]{componente="HypothesisTestViz"}
```yaml
modo: replicacion
escenario: replicacion
previa: 0.1
efecto: 0.5
n: 30
```
:::

## Propiedades

- **El valor p depende de $n$:** un efecto trivial da $p$ diminuto con muestras enormes.
- **Variabilidad entre réplicas:** el valor p de una réplica es muy incierto salvo con potencia alta.
- **La diferencia entre "significativo" y "no significativo" no es significativa:** comparar dos valores p no prueba que los efectos difieran.
- **Complementos:** intervalos de confianza y tamaños del efecto informan magnitud e incertidumbre.

:::figura[Efecto de 0.03 con muestras crecientes: el valor p termina siendo minúsculo aunque el efecto sea irrelevante.]{componente="HypothesisTestViz"}
```yaml
modo: practica
d: 0.03
relevante: 0.2
```
:::

## Errores comunes

- **"Hay 3 % de probabilidad de que los resultados se deban al azar".** El cálculo supone desde el inicio que todo es azar.
- **"p > 0.05 demuestra que no hay efecto".** Solo indica que los datos son compatibles con la nula, y quizá con muchos efectos.
- **"p = 0.001 indica un efecto más importante que p = 0.04".** La diferencia puede venir solo del tamaño de muestra.

:::figura[El mismo efecto de 0.5 con 40 observaciones: cerca del 88 % de las réplicas son significativas y los valores p cambian menos.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0.5
n: 40
```
:::

## Conexiones

Precisa el significado del [[valor-p]] y del [[nivel-de-significancia]]. La confusión entre probabilidades condicionales es la del [[teorema-de-bayes]]. Sus consecuencias aparecen en el [[p-hacking]], en la [[crisis-de-replicacion]] y en la distinción entre [[significancia-estadistica-vs-significancia-practica]].

## Formulario

:::formula[Valor p]
$$
p = P_{H_0}(T \text{ al menos tan extremo como } t_{\text{obs}})
$$

- $p$: valor p; $P_{H_0}$: probabilidad bajo la nula; $T$: estadístico; $t_{\text{obs}}$: su valor observado. No es $P(H_0 \mid \text{datos})$.
:::

:::formula[Valor predictivo positivo]
$$
\text{VPP} = \frac{\pi(1 - \beta)}{\pi(1 - \beta) + (1 - \pi)\alpha}
$$

- $\text{VPP}$: proporción de hallazgos significativos que son reales; $\pi$: proporción previa de efectos reales; $1 - \beta$: potencia; $\alpha$: nivel.
:::
