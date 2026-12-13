---
id: error-tipo-i-y-error-tipo-ii
titulo: Error tipo I y error tipo II
titulo_en: Type I and type II errors
alias:
  - falso positivo
  - falso negativo
  - alfa y beta
modulo: 6
submodulo: '6.4'
orden: 4
nivel: basico
prerrequisitos:
  - region-de-rechazo-y-valor-critico
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - errores
  - decisión
resumen: >
  El error tipo I es rechazar la hipótesis nula cuando es verdadera, con probabilidad alfa; el error tipo II
  es no rechazarla cuando es falsa, con probabilidad beta. Reducir uno, con n fija, aumenta el otro.
formula: '\alpha = P(\text{rechazar } H_0 \mid H_0\ \text{cierta}),\qquad \beta = P(\text{no rechazar } H_0 \mid H_1\ \text{cierta})'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.5
    n: 20
    verdad: alternativa
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
publicado: true
---

## Intuición

Una prueba de detección de humo puede fallar de dos maneras: sonar sin que haya fuego (falsa alarma) o quedarse callada durante un incendio. Una prueba de hipótesis tiene los mismos dos errores. El **error tipo I** es rechazar $H_0$ cuando es cierta: declarar un efecto que no existe. El **error tipo II** es no rechazar $H_0$ cuando es falsa: pasar por alto un efecto real.

Con un tamaño de muestra fijo, los dos errores compiten. Hacer la alarma menos sensible reduce las falsas alarmas pero deja pasar más incendios. La forma de reducir ambos a la vez es obtener más información: más datos separan las distribuciones del estadístico bajo cada hipótesis.

## Definición

:::definicion[Errores de una prueba]
|  | $H_0$ cierta | $H_1$ cierta |
|---|---|---|
| Rechazar $H_0$ | Error tipo I (probabilidad $\alpha$) | Decisión correcta (potencia $1 - \beta$) |
| No rechazar $H_0$ | Decisión correcta ($1 - \alpha$) | Error tipo II (probabilidad $\beta$) |
:::

Para una prueba $z$ bilateral con efecto estandarizado $\delta$ y $n$ datos:
$$
\beta = \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) - \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big).
$$

:::nota[Qué significa cada símbolo]
- $\alpha$: probabilidad de error tipo I; $\beta$: probabilidad de error tipo II; $1 - \beta$: potencia.
- $\delta$: efecto estandarizado, diferencia de medias entre la desviación; $n$: tamaño de muestra.
- $\Phi$: distribución normal estándar; $z_{1-\alpha/2}$: valor crítico.
:::

## Cómo usar la visualización

Bajo la curva azul ($H_0$), las colas rojas tienen área $\alpha$. Bajo la curva naranja ($H_1$, efecto 0.5 y $n = 20$), la zona verde es la potencia y la gris es $\beta$. Los estudios simulados se generan bajo la alternativa; los grises son errores tipo II.

Experimentos sugeridos:

1. Bajar $\alpha$ a 0.01: el área roja se reduce y la gris crece; menos falsos positivos, más falsos negativos.
2. Subir $n$ a 80: la zona gris casi desaparece sin tocar $\alpha$.
3. Cambiar a datos bajo la nula: los puntos rojos son ahora errores tipo I, cerca del 5 %.

## Ejemplo

Paneles solares de potencia nominal 500 W, con $\sigma = 6$ W, $n = 25$, prueba bilateral al 5 % de $H_0: \mu = 500$. Supongamos que en realidad $\mu = 497$.

1. Efecto estandarizado: $\delta = -3/6 = -0.5$, de modo que $\delta\sqrt{n} = -2.5$.
2. Error tipo II: con $\delta\sqrt{n} = -2.5$, $\beta = \Phi(1.96 + 2.5) - \Phi(-1.96 + 2.5) = \Phi(4.46) - \Phi(0.54) = 0.295$.
3. Potencia: $1 - \beta = 0.705$.
4. Si $\mu$ fuera realmente 500, el error tipo I sería $\alpha = 0.05$.

:::figura[El caso de los paneles: efecto de 0.5 desviaciones con 25 observaciones, beta cercana a 0.3.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.5
n: 25
verdad: alternativa
```
:::

## Propiedades

- **Compromiso con n fija:** reducir $\alpha$ aumenta $\beta$.
- **β depende del efecto verdadero:** no es un número único sino una función del parámetro.
- **Más datos reducen β** sin cambiar $\alpha$.
- **Tasas a largo plazo:** describen la frecuencia de cada error en muchas repeticiones, no la probabilidad de que una decisión concreta sea errónea.

:::figura[Nivel 0.01 con el mismo efecto: menos falsos positivos a cambio de más falsos negativos.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.5
n: 25
alfa: 0.01
verdad: alternativa
```
:::

## Errores comunes

- **Pensar que α es la probabilidad de que $H_0$ sea cierta tras rechazarla.** Es la probabilidad de rechazar si fuera cierta.
- **Ignorar β.** Un estudio pequeño casi nunca rechaza aunque el efecto exista; no rechazar no es evidencia de ausencia.
- **Fijar α muy bajo sin considerar el costo de β.** En detección temprana de enfermedades un falso negativo puede ser peor.

:::figura[Estudio pequeño, n = 6: con un efecto real de 0.5 la prueba falla la mayoría de las veces.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.5
n: 6
verdad: alternativa
```
:::

## Conexiones

Los errores se definen a partir de la [[region-de-rechazo-y-valor-critico]]. La probabilidad de error tipo I es el [[nivel-de-significancia]] y el complemento de β es la [[potencia-estadistica]], cuya dependencia del efecto muestra la [[curva-de-potencia]].

## Formulario

:::formula[Errores]
$$
\alpha = P_{H_0}(\text{rechazar}),\qquad \beta = P_{H_1}(\text{no rechazar})
$$

- $H_0$, $H_1$: hipótesis nula y alternativa; $P_{H_0}$, $P_{H_1}$: probabilidades cuando cada una es cierta; $\alpha$: error tipo I; $\beta$: error tipo II.
:::

:::formula[β de la prueba z bilateral]
$$
\beta = \Phi\big(z_{1-\alpha/2} - \delta\sqrt{n}\big) - \Phi\big(-z_{1-\alpha/2} - \delta\sqrt{n}\big)
$$

- $\beta$: probabilidad de no rechazar cuando el efecto es $\delta$; $\delta$: efecto estandarizado; $n$: tamaño; $\Phi$: normal estándar; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha.
:::
