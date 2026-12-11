---
id: pruebas-de-una-y-dos-colas
titulo: Pruebas de una y dos colas
titulo_en: One-tailed and two-tailed tests
alias:
  - prueba unilateral
  - prueba bilateral
  - prueba de una cola
modulo: 6
submodulo: '6.4'
orden: 10
nivel: basico
prerrequisitos:
  - region-de-rechazo-y-valor-critico
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - alternativa
  - colas
resumen: >
  Una prueba de dos colas detecta desviaciones en ambas direcciones; una de una cola concentra el nivel en una
  sola dirección, con más potencia ahí y ninguna en la contraria. La elección se hace antes de ver los datos.
formula: 'p_{\text{una cola}} = 1 - \Phi(z),\qquad p_{\text{dos colas}} = 2\big(1 - \Phi(|z|)\big)'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.35
    n: 30
    colas: mayor
    verdad: alternativa
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
publicado: true
---

## Intuición

Un nuevo fertilizante solo interesa si aumenta el rendimiento; que lo disminuya sería tan malo como que no haga nada. En ese caso la alternativa es direccional, $H_1: \mu > \mu_0$, y toda la región de rechazo puede ponerse a la derecha. Eso vuelve la prueba más sensible a aumentos, porque el valor crítico baja de 1.96 a 1.645.

El precio es la ceguera en la otra dirección: una prueba de cola derecha nunca rechaza por un efecto negativo, por grande que sea. Si una disminución también sería relevante (un medicamento que empeora a los pacientes), la prueba debe ser de dos colas. Lo que nunca es válido es elegir la cola después de ver hacia dónde salieron los datos.

## Definición

:::definicion[Una y dos colas]
Para un estadístico $Z$ con distribución $\mathcal{N}(0, 1)$ bajo $H_0: \mu = \mu_0$:

- **Cola derecha** ($H_1: \mu > \mu_0$): rechazar si $Z > z_{1-\alpha}$; $p = 1 - \Phi(z)$.
- **Cola izquierda** ($H_1: \mu < \mu_0$): rechazar si $Z < -z_{1-\alpha}$; $p = \Phi(z)$.
- **Dos colas** ($H_1: \mu \ne \mu_0$): rechazar si $|Z| > z_{1-\alpha/2}$; $p = 2(1 - \Phi(|z|))$.
:::

:::nota[Qué significa cada símbolo]
- $Z$: estadístico; $z$: su valor observado; $\Phi$: normal estándar.
- $\mu$: media; $\mu_0$: valor bajo la nula; $\alpha$: nivel; $z_q$: cuantil normal.
- $p$: valor p.
:::

## Cómo usar la visualización

Prueba de cola derecha con efecto real 0.35 y $n = 30$: toda la región de rechazo está a la derecha. El selector permite cambiar a dos colas o a cola izquierda con los mismos datos.

Experimentos sugeridos:

1. Comparar la potencia con cola derecha (0.61) y con dos colas (0.48).
2. Cambiar a cola izquierda: la potencia contra este efecto positivo cae casi a cero.
3. Poner el efecto en $-0.35$ con cola derecha: tampoco se detecta.

## Ejemplo

Rendimiento con un fertilizante: $z = 1.80$.

1. Cola derecha: $p = 1 - \Phi(1.80) = 0.036$; al 5 % se rechaza.
2. Dos colas: $p = 0.072$; al 5 % no se rechaza.
3. Si la alternativa direccional se fijó en el protocolo antes del ensayo, la conclusión de una cola es válida.
4. Si se eligió después de ver $z = 1.80$, el nivel real de la prueba es 10 %, no 5 %.

:::figura[El ensayo del fertilizante analizado a dos colas: la misma evidencia rinde menos potencia.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.35
n: 30
colas: dos-colas
verdad: alternativa
```
:::

## Propiedades

- **Mismo nivel, distinta región:** ambas tienen probabilidad $\alpha$ de error tipo I.
- **Más potencia en la dirección elegida:** el valor crítico unilateral es menor.
- **Relación de valores p:** con distribución simétrica, $p_{\text{dos}} = 2\,p_{\text{una}}$ cuando el efecto va en la dirección elegida.
- **Intervalos:** la prueba de una cola corresponde a un intervalo de confianza de un solo lado.

:::figura[Valores p de una prueba de cola derecha cuando el efecto real es positivo: se acumulan cerca de 0.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0.35
n: 30
colas: mayor
```
:::

## Errores comunes

- **Elegir la cola a la vista de los datos.** Duplica la tasa real de falsos positivos.
- **Usar una cola para "rescatar" un resultado no significativo.** Es una forma de p-hacking.
- **Ignorar efectos en la dirección contraria cuando importan.** Un tratamiento dañino pasa inadvertido.

:::figura[Prueba de cola izquierda frente a un efecto positivo: la prueba casi nunca rechaza.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.35
n: 30
colas: menor
verdad: alternativa
```
:::

## Conexiones

La elección de colas define la [[region-de-rechazo-y-valor-critico]] y cambia el [[valor-p]] y la [[potencia-estadistica]]. Las pruebas de una cola son las que admiten [[pruebas-uniformemente-mas-potentes]]. Elegirlas a posteriori es una forma de [[p-hacking]].

## Formulario

:::formula[Valores críticos]
$$
z_{1-\alpha}\ \text{(una cola)},\qquad z_{1-\alpha/2}\ \text{(dos colas)}
$$

- $z_{1-\alpha}$, $z_{1-\alpha/2}$: cuantiles normales; $\alpha$: nivel. Con $\alpha = 0.05$ valen 1.645 y 1.960.
:::

:::formula[Valores p]
$$
p_{\text{una}} = 1 - \Phi(z),\qquad p_{\text{dos}} = 2\big(1 - \Phi(|z|)\big)
$$

- $p_{\text{una}}$, $p_{\text{dos}}$: valores p de cola derecha y bilateral; $z$: estadístico observado; $\Phi$: normal estándar.
:::
