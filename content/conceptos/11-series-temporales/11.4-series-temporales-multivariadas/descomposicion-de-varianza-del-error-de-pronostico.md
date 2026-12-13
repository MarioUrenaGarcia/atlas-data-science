---
id: descomposicion-de-varianza-del-error-de-pronostico
titulo: Descomposición de varianza del error de pronóstico
titulo_en: Forecast error variance decomposition
alias:
  - FEVD
  - descomposición de varianza
modulo: 11
submodulo: '11.4'
orden: 4
nivel: avanzado
prerrequisitos:
  - funciones-de-impulso-respuesta
etiquetas:
  - VAR
  - varianza
  - choques
  - multivariado
resumen: >
  La descomposición de varianza dice qué proporción de la incertidumbre del pronóstico de cada variable, a cada horizonte,
  se debe a cada choque ortogonal del VAR.
formula: '\omega_{ij}(h) = \frac{\sum_{s=0}^{h-1} \theta_{ij,s}^2}{\sum_{s=0}^{h-1}\sum_{l=1}^{k} \theta_{il,s}^2}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: descomposicion-varianza
    matriz: [0.5, 0, 0.6, 0.3]
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Al pronosticar el desempleo a un año, el error tiene varias fuentes: sorpresas en el propio desempleo, en la inflación y en la tasa de interés que ocurrirán durante ese año. La **descomposición de varianza** reparte la varianza total del error de pronóstico entre esas fuentes. A un mes, casi toda la incertidumbre del desempleo viene de sus propias sorpresas; a dos años, tal vez la mitad venga de las sorpresas de la tasa de interés, cuyo efecto tarda en llegar.

Es el complemento de las funciones de impulso-respuesta: estas dicen cómo responde cada variable a cada choque; la descomposición dice qué tan importante es cada choque para cada variable. Hereda de ellas la dependencia del orden de Cholesky.

## Definición

:::definicion[Descomposición de varianza]
Con las respuestas ortogonalizadas $\boldsymbol\Theta_s$ de un VAR de $k$ variables, el error de pronóstico a $h$ pasos de la variable $i$ tiene varianza $\sum_{s=0}^{h-1}\sum_{l=1}^{k} \theta_{il,s}^2$. La proporción debida al choque $j$ es

$$
\omega_{ij}(h) = \frac{\sum_{s=0}^{h-1} \theta_{ij,s}^2}{\sum_{s=0}^{h-1}\sum_{l=1}^{k} \theta_{il,s}^2},
$$

y para cada $i$ y $h$ las proporciones suman uno.
:::

:::nota[Qué significa cada símbolo]
- $\theta_{ij,s}$: entrada $(i, j)$ de $\boldsymbol\Theta_s$, la respuesta de la variable $i$ al choque $j$ después de $s$ periodos.
- $k$: número de variables; $h$: horizonte.
- $\omega_{ij}(h)$: proporción de la varianza del error de la variable $i$ a $h$ pasos explicada por el choque $j$.
:::

## Cómo usar la visualización

Los controles fijan la matriz del VAR(1), la correlación de las innovaciones y el orden de Cholesky. Hay un panel por variable: cada barra apilada es un horizonte $h$ y reparte la varianza del error de pronóstico a $h$ pasos entre el choque de $y_1$ (abajo) y el de $y_2$ (arriba). Al reproducir, los horizontes se agregan de uno en uno, de 1 a 20, y el encabezado calcula la proporción de $y_2$ que explica el choque de $y_1$.

Experimentos sugeridos: con un efecto fuerte de $y_1$ sobre $y_2$, ver cómo crece con el horizonte la parte de $y_2$ explicada por el primer choque; subir la correlación y cambiar el orden para comparar; poner en cero el efecto cruzado y ver que cada variable solo depende de su choque.

## Ejemplo

Con el VAR del ejemplo de impulso-respuesta, $\boldsymbol\Sigma = \mathbf{I}$. Respuestas de la segunda variable: al choque 1, $(0, 0.4, 0.32)$; al choque 2, $(1, 0.3, 0.09)$.

1. Horizonte 1: varianza $0^2 + 1^2 = 1$; proporción del choque 1: 0.
2. Horizonte 2: $(0 + 0.16) + (1 + 0.09) = 1.25$; proporción del choque 1: $0.16/1.25 = 0.128$.
3. Horizonte 3: $(0.16 + 0.1024) + (1.09 + 0.0081) = 1.3605$; proporción del choque 1: $0.2624/1.3605 = 0.193$.

:::figura[El VAR del ejemplo con innovaciones independientes: el choque de y₁ explica 0 de y₂ en el horizonte 1, 0.128 en el 2 y 0.193 en el 3.]{componente="ARMAGenerator"}
```yaml
modo: descomposicion-varianza
matriz: [0.5, 0, 0.4, 0.3]
rho: 0
```
:::

## Propiedades

- **Suman uno** para cada variable y horizonte.
- **Horizonte 1.** Con el orden de Cholesky, la primera variable atribuye toda su varianza a su propio choque.
- **Convergen** a valores fijos cuando el horizonte crece, si el VAR es estacionario.

## Errores comunes

- **Ignorar la dependencia del orden.** Las proporciones cambian si se reordenan las variables.
- **Leerla como importancia causal.** Mide aporte a la varianza del pronóstico dentro del modelo.
- **Comparar horizontes muy largos con pocos datos.** La incertidumbre de las estimaciones crece.

:::figura[El mismo VAR con innovaciones correlacionadas, ρ = 0.8, y y₂ primero: el choque de y₁ explica solo 6.9 % de y₂ en el horizonte 20, contra 76.2 % con el orden y₁, y₂.]{componente="ARMAGenerator"}
```yaml
modo: descomposicion-varianza
matriz: [0.5, 0, 0.4, 0.3]
rho: 0.8
orden: "21"
```
:::

## Conexiones

Usa las [[funciones-de-impulso-respuesta]] de los [[vectores-autorregresivos-var]] y reparte la [[varianza]] del error de pronóstico entre los choques.

## Formulario

:::formula[Proporción de la varianza]
$$
\omega_{ij}(h) = \frac{\sum_{s=0}^{h-1} \theta_{ij,s}^2}{\sum_{s=0}^{h-1}\sum_{l=1}^{k} \theta_{il,s}^2}
$$

- $\theta_{ij,s}$: respuesta ortogonalizada; $h$: horizonte; $k$: variables.
:::
