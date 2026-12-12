---
id: nivel-de-significancia
titulo: Nivel de significancia
titulo_en: Significance level
alias:
  - alfa
  - tamaño de la prueba
modulo: 6
submodulo: '6.4'
orden: 5
nivel: basico
prerrequisitos:
  - error-tipo-i-y-error-tipo-ii
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - alfa
  - error tipo I
resumen: >
  Es la probabilidad máxima de rechazar la hipótesis nula cuando es verdadera, fijada antes de ver los datos.
  Valores usuales son 0.05 y 0.01; elegirlo implica decidir cuánto riesgo de falsa alarma se tolera.
formula: '\alpha = \sup_{\theta \in \Theta_0} P_\theta(\text{rechazar } H_0)'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.3
    n: 40
    alfa: 0.1
    verdad: nula
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
publicado: true
---

## Intuición

Antes de un experimento se decide cuánto riesgo de falsa alarma se está dispuesto a aceptar. Si se fija un **nivel de significancia** $\alpha = 0.05$, se acepta que, cuando no hay efecto, una de cada veinte pruebas declarará uno por azar. Con $\alpha = 0.01$ la falsa alarma es más rara, pero hace falta evidencia más fuerte para rechazar.

El valor 0.05 es una convención histórica, no una propiedad de la naturaleza. En física de partículas se usan umbrales de cinco desviaciones estándar ($\alpha \approx 3 \times 10^{-7}$); en estudios exploratorios, a veces 0.10. La elección debe considerar el costo de cada tipo de error y el número de pruebas que se harán.

## Definición

:::definicion[Nivel y tamaño]
Una prueba con región de rechazo $R$ tiene **nivel** $\alpha$ si $P_\theta(\mathbf{X} \in R) \le \alpha$ para todo $\theta \in \Theta_0$. Su **tamaño** es $\sup_{\theta \in \Theta_0} P_\theta(\mathbf{X} \in R)$. Con datos continuos y nula simple, ambos coinciden.
:::

Con datos discretos no siempre se puede lograr un tamaño exactamente igual a $\alpha$; entonces se usa la región más grande con tamaño menor o igual a $\alpha$.

:::nota[Qué significa cada símbolo]
- $\alpha$: nivel de significancia; $R$: región de rechazo; $\mathbf{X}$: muestra.
- $\theta$: parámetro; $\Theta_0$: valores bajo $H_0$; $\sup$: supremo.
:::

## Cómo usar la visualización

Datos generados bajo la nula con nivel 0.10. El área roja bajo la curva azul es $\alpha$ y los puntos rojos son falsas alarmas. Las lecturas comparan la proporción observada de rechazos con $\alpha$.

Experimentos sugeridos:

1. Reproducir 400 estudios: cerca del 10 % rechaza, aunque $H_0$ sea verdadera.
2. Bajar $\alpha$ a 0.01: los valores críticos se alejan y las falsas alarmas casi desaparecen.
3. Cambiar a datos bajo la alternativa y comparar la potencia con $\alpha = 0.10$ y con $\alpha = 0.01$.

## Ejemplo

Tiempos de respuesta de un servidor con meta de 500 ms y $\sigma = 6$ ms: 25 mediciones dan $z = -1.83$, prueba bilateral.

1. Con $\alpha = 0.10$: valor crítico 1.645; $|z| > 1.645$, se rechaza $H_0$.
2. Con $\alpha = 0.05$: valor crítico 1.96; no se rechaza.
3. Con $\alpha = 0.01$: valor crítico 2.576; no se rechaza.
4. La misma evidencia lleva a decisiones distintas según el nivel: por eso el nivel se fija antes de ver los datos y conviene reportar el valor p, 0.067.

:::figura[El caso del servidor al nivel 0.10, con datos generados bajo la nula: cerca de una de cada diez muestras rechaza (8.8 % en estas 400).]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 25
alfa: 0.1
verdad: nula
```
:::

## Propiedades

- **Control del error tipo I:** es la única probabilidad de error que la prueba garantiza directamente.
- **Relación con la potencia:** con $n$ fija, bajar $\alpha$ reduce la potencia.
- **Pruebas múltiples:** al hacer muchas pruebas al nivel $\alpha$, la probabilidad de al menos un falso positivo crece; se corrige con métodos de comparaciones múltiples.
- **Relación con el intervalo:** nivel $\alpha$ corresponde a intervalos de confianza al $1 - \alpha$.

:::figura[Datos bajo la alternativa con nivel 0.01: la prueba es más exigente y su potencia baja.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.3
n: 40
alfa: 0.01
verdad: alternativa
```
:::

## Errores comunes

- **Tratar 0.05 como una frontera mágica.** Un valor p de 0.049 y uno de 0.051 representan evidencia casi idéntica.
- **Ajustar α después de ver el resultado.** Pasar de 0.05 a 0.10 para obtener significancia invalida la prueba.
- **Confundir α con el valor p.** α es un umbral elegido; el valor p se calcula con los datos.

:::figura[Nivel 0.2 con datos bajo la nula: la tasa de falsas alarmas sube a una de cada cinco en promedio (16 % en estos 400 estudios).]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.3
n: 40
alfa: 0.2
verdad: nula
```
:::

## Conexiones

El nivel es la probabilidad del [[error-tipo-i-y-error-tipo-ii|error tipo I]] y fija la [[region-de-rechazo-y-valor-critico]]. Se compara con el [[valor-p]] para decidir y se relaciona con el nivel del [[intervalo-de-confianza]].

## Formulario

:::formula[Tamaño de la prueba]
$$
\alpha = \sup_{\theta \in \Theta_0} P_\theta(\mathbf{X} \in R)
$$

- $\alpha$: tamaño; $\sup$: supremo; $\theta$: parámetro; $\Theta_0$: valores del parámetro bajo $H_0$; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\mathbf{X}$: datos; $R$: región de rechazo.
:::

:::formula[Valores críticos bilaterales]
$$
z_{0.95} = 1.645\ (\alpha = 0.10),\quad z_{0.975} = 1.960\ (\alpha = 0.05),\quad z_{0.995} = 2.576\ (\alpha = 0.01)
$$

- $z_q$: cuantil $q$ de la normal estándar; $\alpha$: nivel de la prueba $z$ de dos colas que usa cada uno.
:::
